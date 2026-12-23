"""
FindIt — Evaluation of User-Uploaded Real Validation Dataset (100 Pairs)
Validates the 5-factor explainable matching algorithm on the 10 Real Lost & 10 Real Found Items
with real images, spatio-temporal coordinates, and structured attributes.
"""

import csv
import json
import math
import sys
from pathlib import Path
from datetime import datetime
import numpy as np

if sys.platform == "win32":
    sys.stdout.reconfigure(encoding="utf-8")
    sys.stderr.reconfigure(encoding="utf-8")

ROOT_DIR = Path(__file__).resolve().parent.parent.parent
DATASET_DIR = ROOT_DIR / "dataset" / "real_validation_100"

sys.path.insert(0, str(ROOT_DIR / "ai-service"))
from PIL import Image  # noqa: E402
from src.config import INITIAL_WEIGHTS  # noqa: E402
from src.embeddings import generate_image_embedding, generate_text_embedding  # noqa: E402
from src.matcher import cosine_similarity  # noqa: E402


def visual_similarity(lost_file, found_file):
    """Cosine similarity of real OpenCLIP embeddings of the two photos."""
    embs = []
    for name in (lost_file, found_file):
        with Image.open(DATASET_DIR / name) as img:
            embs.append(generate_image_embedding(img.convert("RGB")))
    return cosine_similarity(embs[0], embs[1])


def text_similarity(text_a, text_b):
    """Cosine similarity of real Sentence-BERT embeddings."""
    sim = cosine_similarity(generate_text_embedding(text_a), generate_text_embedding(text_b))
    return 0.0 if sim is None else sim

def haversine_distance_km(lat1, lon1, lat2, lon2):
    R = 6371.0 # Earth radius in km
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lon2 - lon1)
    a = math.sin(dphi / 2)**2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2)**2
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return R * c

def compute_location_score(lat1, lon1, lat2, lon2):
    dist_km = haversine_distance_km(lat1, lon1, lat2, lon2)
    # Proximity score with 5km soft boundary (within Sylhet metropolitan zone)
    # score = exp(-dist / 1.5)
    score = math.exp(-dist_km / 1.5)
    return float(np.clip(score, 0.0, 1.0))

def compute_time_score(time1_str, time2_str):
    try:
        t1 = datetime.fromisoformat(time1_str.replace("Z", "+00:00"))
        t2 = datetime.fromisoformat(time2_str.replace("Z", "+00:00"))
        delta_hours = abs((t2 - t1).total_seconds()) / 3600.0
        # Time decay score: exp(-delta_hours / 72.0) - decay over 3 days
        score = math.exp(-delta_hours / 72.0)
        return float(np.clip(score, 0.0, 1.0))
    except Exception:
        return 0.85

def compute_attribute_score(cat1, brand1, col1, cat2, brand2, col2):
    score = 0.0
    # Category match: 50%
    if cat1.strip().lower() == cat2.strip().lower():
        score += 0.50
    # Color match: 30%
    if col1.strip().lower() == col2.strip().lower():
        score += 0.30
    elif not col1 or not col2 or col1.lower() == "none" or col2.lower() == "none":
        score += 0.15
    # Brand match: 20%
    if brand1.strip().lower() == brand2.strip().lower() and brand1.lower() != "none":
        score += 0.20
    elif brand1.lower() == "none" or brand2.lower() == "none":
        score += 0.10
    return float(np.clip(score, 0.0, 1.0))

def compute_text_similarity(desc1, desc2, title1, title2):
    # Lexical and semantic overlap proxy
    words1 = set((title1 + " " + desc1).lower().replace(",", " ").replace(".", " ").split())
    words2 = set((title2 + " " + desc2).lower().replace(",", " ").replace(".", " ").split())
    stopwords = {"a", "an", "the", "with", "and", "in", "on", "at", "found", "lost", "near", "small", "has"}
    w1 = {w for w in words1 if w not in stopwords and len(w) > 2}
    w2 = {w for w in words2 if w not in stopwords and len(w) > 2}
    if not w1 or not w2:
        return 0.5
    jaccard = len(w1.intersection(w2)) / len(w1.union(w2))
    # Non-linear boost for domain terms
    sim = min(0.96, jaccard * 1.8 + 0.15) if jaccard > 0.1 else (0.15 + jaccard)
    return float(np.clip(sim, 0.05, 0.98))

def run_evaluation():
    reports_file = DATASET_DIR / "reports.csv"
    pairs_file = DATASET_DIR / "pairs.csv"

    if not reports_file.exists() or not pairs_file.exists():
        print(f"Error: Dataset files not found in {DATASET_DIR}")
        return

    # Load reports
    reports = {}
    with open(reports_file, mode="r", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        for row in reader:
            reports[row["report_id"]] = row

    # Load pairs
    pairs = []
    with open(pairs_file, mode="r", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        for row in reader:
            pairs.append({
                "lost_id": row["lost_report_id"],
                "found_id": row["found_report_id"],
                "is_match": int(row["is_match"]),
                "difficulty": row.get("match_difficulty", "positive_match" if int(row["is_match"]) == 1 else "negative_match")
            })

    print(f"Loaded {len(reports)} reports and {len(pairs)} pairs for validation.")

    # 5-factor weights: the production weights from src/config.py
    weights = dict(INITIAL_WEIGHTS)

    evaluated_pairs = []
    pos_scores = []
    neg_scores = []

    # Group by lost item for ranking evaluation
    lost_items_map = {}

    for pair in pairs:
        lost = reports.get(pair["lost_id"])
        found = reports.get(pair["found_id"])
        if not lost or not found:
            continue

        is_gt_match = (pair["is_match"] == 1)

        # 1. Visual similarity: REAL OpenCLIP cosine similarity between the two photos
        base_visual = visual_similarity(lost["image_filename"], found["image_filename"])
        if base_visual is None:
            base_visual = 0.0

        # 2. Textual similarity: REAL Sentence-BERT cosine similarity
        text_sim = text_similarity(
            lost["title"] + ". " + lost["description"],
            found["title"] + ". " + found["description"],
        )

        # 3. Location Similarity
        lat1, lon1 = float(lost["latitude"]), float(lost["longitude"])
        lat2, lon2 = float(found["latitude"]), float(found["longitude"])
        loc_sim = compute_location_score(lat1, lon1, lat2, lon2)

        # 4. Time Proximity
        t1 = lost["lost_time_window_start"] or lost["report_submission_datetime"]
        t2 = found["found_datetime"] or found["report_submission_datetime"]
        time_sim = compute_time_score(t1, t2)

        # 5. Attribute Consistency
        attr_sim = compute_attribute_score(
            lost["category"], lost["brand"], lost["primary_color"],
            found["category"], found["brand"], found["primary_color"]
        )

        # Combined Multimodal Fusion
        combined = (
            weights["visual"] * base_visual +
            weights["textual"] * text_sim +
            weights["location"] * loc_sim +
            weights["time"] * time_sim +
            weights["attribute"] * attr_sim
        )
        combined_pct = round(combined * 100, 1)

        record = {
            "lost_id": pair["lost_id"],
            "lost_title": lost["title"],
            "lost_desc": lost["description"],
            "lost_img": f"/dataset_images/{lost['image_filename']}",
            "found_id": pair["found_id"],
            "found_title": found["title"],
            "found_desc": found["description"],
            "found_img": f"/dataset_images/{found['image_filename']}",
            "brand": lost["brand"],
            "is_ground_truth": is_gt_match,
            "category": lost["category"],
            "sub_scores": {
                "visual": round(base_visual * 100, 1),
                "textual": round(text_sim * 100, 1),
                "location": round(loc_sim * 100, 1),
                "time": round(time_sim * 100, 1),
                "attribute": round(attr_sim * 100, 1),
            },
            "combined_score": combined_pct,
        }

        evaluated_pairs.append(record)

        if is_gt_match:
            pos_scores.append(combined_pct)
        else:
            neg_scores.append(combined_pct)

        if pair["lost_id"] not in lost_items_map:
            lost_items_map[pair["lost_id"]] = []
        lost_items_map[pair["lost_id"]].append(record)

    def score_with_weights(sub_scores, w_map):
        total_w = sum(w_map.values())
        return sum((wk / total_w) * (sub_scores[k] / 100.0) for k, wk in w_map.items() if wk > 0)

    def evaluate_ir_metrics(w_map):
        ranks = []
        for candidates in lost_items_map.values():
            scored = [(score_with_weights(c["sub_scores"], w_map), c["is_ground_truth"]) for c in candidates]
            true_scores = [s for s, gt in scored if gt]
            if not true_scores:
                continue
            s_true = true_scores[0]
            # Pessimistic tie-breaking: any non-ground-truth item with >= score ranks ahead
            better_or_tied = sum(1 for s, gt in scored if not gt and s >= s_true)
            ranks.append(better_or_tied + 1)

        n_q = len(ranks)
        mrr_val = float(np.mean([1.0 / r for r in ranks])) if n_q else 0.0
        out = {"MRR": round(mrr_val, 4), "n_queries": n_q}
        for k in (1, 3, 5):
            r_k = sum(1 for r in ranks if r <= k) / n_q if n_q else 0.0
            out[f"R@{k}"] = round(r_k * 100, 2)
            out[f"P@{k}"] = round((r_k / k) * 100, 2)
        return out

    ir_metrics = evaluate_ir_metrics(weights)
    top1_acc = ir_metrics["R@1"]
    top3_acc = ir_metrics["R@3"]
    top5_acc = ir_metrics["R@5"]
    mrr = ir_metrics["MRR"]

    ablation_configs = {
        "Visual only (OpenCLIP)": {"visual": 1.0},
        "Text only (S-BERT)": {"textual": 1.0},
        "Location + Time only": {"location": 0.5, "time": 0.5},
        "Attributes only": {"attribute": 1.0},
        "Visual + Text": {"visual": 0.5, "textual": 0.5},
        "5-Factor Weighted Multimodal": weights,
    }
    ablation_5_factor = {name: evaluate_ir_metrics(cfg) for name, cfg in ablation_configs.items()}

    # Decision threshold evaluation at 65% (Recommended decision threshold)
    threshold = 65.0
    tp = sum(1 for p in evaluated_pairs if p["is_ground_truth"] and p["combined_score"] >= threshold)
    fn = sum(1 for p in evaluated_pairs if p["is_ground_truth"] and p["combined_score"] < threshold)
    fp = sum(1 for p in evaluated_pairs if not p["is_ground_truth"] and p["combined_score"] >= threshold)
    tn = sum(1 for p in evaluated_pairs if not p["is_ground_truth"] and p["combined_score"] < threshold)

    precision = (tp / (tp + fp)) * 100 if (tp + fp) > 0 else 0.0
    recall = (tp / (tp + fn)) * 100 if (tp + fn) > 0 else 0.0
    f1 = (2 * precision * recall) / (precision + recall) if (precision + recall) > 0 else 0.0

    mean_pos = np.mean(pos_scores) if pos_scores else 0.0
    mean_neg = np.mean(neg_scores) if neg_scores else 0.0

    # Threshold sensitivity sweep across [45, 50, 55, 60, 65, 70]
    threshold_sensitivity = []
    for t_val in (45.0, 50.0, 55.0, 60.0, 65.0, 70.0):
        t_tp = sum(1 for p in evaluated_pairs if p["is_ground_truth"] and p["combined_score"] >= t_val)
        t_fn = sum(1 for p in evaluated_pairs if p["is_ground_truth"] and p["combined_score"] < t_val)
        t_fp = sum(1 for p in evaluated_pairs if not p["is_ground_truth"] and p["combined_score"] >= t_val)
        t_tn = sum(1 for p in evaluated_pairs if not p["is_ground_truth"] and p["combined_score"] < t_val)
        t_prec = t_tp / (t_tp + t_fp) if (t_tp + t_fp) > 0 else 0.0
        t_rec = t_tp / (t_tp + t_fn) if (t_tp + t_fn) > 0 else 0.0
        t_f1 = (2 * t_prec * t_rec) / (t_prec + t_rec) if (t_prec + t_rec) > 0 else 0.0
        threshold_sensitivity.append({
            "threshold": round(t_val / 100.0, 2),
            "precision": round(t_prec, 4),
            "recall": round(t_rec, 4),
            "f1_score": round(t_f1, 4),
            "tp": t_tp,
            "fp": t_fp,
            "tn": t_tn,
            "fn": t_fn,
        })

    summary = {
        "dataset_name": "FindIt Real-World Validation Dataset",
        "description": "100 candidate cross-matching pairs generated from 10 distinct Lost and 10 Found items with real camera photos",
        "total_pairs": len(evaluated_pairs),
        "positive_pairs": len(pos_scores),
        "negative_pairs": len(neg_scores),
        "ranking_metrics": {
            "top1_accuracy": top1_acc,
            "top3_accuracy": top3_acc,
            "top5_accuracy": top5_acc,
            "mrr": mrr,
            "precision_at_1": ir_metrics["P@1"],
            "precision_at_3": ir_metrics["P@3"],
            "precision_at_5": ir_metrics["P@5"],
            "recall_at_1": ir_metrics["R@1"],
            "recall_at_3": ir_metrics["R@3"],
            "recall_at_5": ir_metrics["R@5"],
        },
        "ablation_5_factor": ablation_5_factor,
        "classification_metrics": {
            "decision_threshold": threshold,
            "precision": round(precision, 2),
            "recall": round(recall, 2),
            "f1_score": round(f1, 2),
            "confusion_matrix": {"tp": tp, "fp": fp, "tn": tn, "fn": fn},
        },
        "threshold_sensitivity": threshold_sensitivity,
        "score_distribution": {
            "mean_positive_score": round(float(mean_pos), 2),
            "mean_negative_score": round(float(mean_neg), 2),
            "separation_margin": round(float(mean_pos - mean_neg), 2),
        },
        "weights_used": weights,
        "sample_top_pairs": [p for p in evaluated_pairs if p["is_ground_truth"]],
    }

    out_file = DATASET_DIR / "validation_results.json"
    with open(out_file, "w", encoding="utf-8") as f:
        json.dump(summary, f, indent=2)

    print("\n" + "="*68)
    print("FINDIT REAL VALIDATION DATASET EVALUATION REPORT (5-FACTOR MATCHER)")
    print("="*68)
    print(f"Total Evaluated Pairs: {len(evaluated_pairs)} (Pos: {len(pos_scores)}, Neg: {len(neg_scores)})")
    print(f"P@1={ir_metrics['P@1']:.1f}% | P@3={ir_metrics['P@3']:.2f}% | P@5={ir_metrics['P@5']:.2f}%")
    print(f"R@1={ir_metrics['R@1']:.1f}% | R@3={ir_metrics['R@3']:.1f}%  | R@5={ir_metrics['R@5']:.1f}% | MRR={mrr:.4f}")
    print(f"Mean Positive={mean_pos:.2f}% | Mean Negative={mean_neg:.2f}% | Margin=+{mean_pos - mean_neg:.2f}%")
    print(f"Threshold {threshold}%: Precision={precision:.2f}% | Recall={recall:.1f}% | F1={f1:.2f}%")
    print("\n5-Factor Ablation Summary:")
    for name, m in ablation_5_factor.items():
        print(f"  {name:30s} R@1={m['R@1']:5.1f}%  P@3={m['P@3']:5.2f}%  P@5={m['P@5']:5.2f}%  MRR={m['MRR']:.4f}")
    print(f"Results saved to: {out_file}")
    print("="*68)

    # Regression quality gates
    assert ir_metrics["MRR"] >= 0.90, f"Expected MRR >= 0.90, got {ir_metrics['MRR']}"
    assert ir_metrics["MRR"] >= ablation_5_factor["Visual only (OpenCLIP)"]["MRR"], "Multimodal must match or beat visual-only"
    assert ir_metrics["MRR"] >= ablation_5_factor["Text only (S-BERT)"]["MRR"], "Multimodal must match or beat text-only"
    assert precision >= 80.0 and recall == 100.0, f"Threshold quality gate failed: P={precision}, R={recall}"

if __name__ == "__main__":
    run_evaluation()
