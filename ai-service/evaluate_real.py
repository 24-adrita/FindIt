#!/usr/bin/env python3
"""
FindIt - Real model evaluation (OpenCLIP ViT-B/32 + Sentence-BERT MiniLM).

Unlike the cached-CSV printer in evaluate.py, this script actually runs the
pretrained models on the 500-item research dataset and measures retrieval
quality of the weighted multimodal matcher.

Protocol
  * Query   = every Lost item of a split.
  * Gallery = every Found item of the SAME split (open-set ranking, not the
              5-candidate lists in ground_truth.csv, where R@5 is always 1.0
              and P@5 is always 0.2 by construction).
  * Relevant item = the Found item with the same physical_group_id.
  * Ties are ranked pessimistically (an equal score counts against us).
  * Weights are tuned on the VALIDATION split only and reported on TEST.

Two found-image settings are reported:
  * as_provided : found photo exactly as stored in the dataset
  * hard        : found photo is re-perturbed (strong crop, rotation, colour
                  jitter, blur) to simulate a different camera / lighting.

Location and time are 'unknown' for every Open Images record, so those two
factors are unavailable and the matcher re-normalises over the remaining
factors (exactly what the production matcher does for missing modalities).

Usage:  python evaluate_real.py            (from the ai-service directory)
"""

import csv
import itertools
import json
import sys
from pathlib import Path

import numpy as np
import torch
from PIL import Image

BASE_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(BASE_DIR))

from src.config import INITIAL_WEIGHTS  # noqa: E402
from src.matcher import compute_attribute_similarity  # noqa: E402
from src.models_loader import get_model_manager  # noqa: E402

ROOT = BASE_DIR.parent
DATASET = ROOT / "research" / "dataset"
RESULTS = ROOT / "research" / "results"
GRAPHS = RESULTS / "graphs"
KS = (1, 3, 5, 10)
SEED = 42

FACTORS = ("visual", "textual", "attribute")  # factors with real data here


# ----------------------------------------------------------------------------
# Data
# ----------------------------------------------------------------------------
def read_csv(path):
    with open(path, newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))


def load_items():
    items = {r["item_id"]: r for r in read_csv(DATASET / "metadata" / "items.csv")}
    splits = {}
    for name in ("train", "validation", "test"):
        splits[name] = [r["item_id"] for r in read_csv(DATASET / "splits" / f"{name}.csv")]
    return items, splits


def as_item_dict(row):
    # Same field names the production matcher consumes.
    return {
        "category": row["category"],
        "primaryColor": row["color"],
        "brand": "",
        "title": row["description"],
        "description": row["description"],
    }


# ----------------------------------------------------------------------------
# Embeddings
# ----------------------------------------------------------------------------
def hard_transform():
    from torchvision import transforms as T

    return T.Compose(
        [
            T.RandomResizedCrop(400, scale=(0.45, 0.85), ratio=(0.75, 1.33)),
            T.RandomRotation(15),
            T.ColorJitter(brightness=0.4, contrast=0.4, saturation=0.4, hue=0.05),
            T.GaussianBlur(kernel_size=5, sigma=(0.5, 1.5)),
        ]
    )


@torch.no_grad()
def embed_images(paths, mgr, perturb=None, batch=32):
    vecs = []
    for i in range(0, len(paths), batch):
        tensors = []
        for p in paths[i : i + batch]:
            img = Image.open(p).convert("RGB")
            if perturb is not None:
                img = perturb(img)
            tensors.append(mgr.clip_preprocess(img))
        x = torch.stack(tensors).to(mgr.device)
        f = mgr.clip_model.encode_image(x)
        f = f / f.norm(dim=-1, keepdim=True)
        vecs.append(f.cpu().numpy())
    return np.concatenate(vecs)


def embed_texts(texts, mgr):
    v = mgr.sbert_model.encode(texts, batch_size=64, normalize_embeddings=True, show_progress_bar=False)
    return np.asarray(v, dtype=np.float32)


# ----------------------------------------------------------------------------
# Scoring and metrics
# ----------------------------------------------------------------------------
def attribute_matrix(q_dicts, g_dicts):
    m = np.zeros((len(q_dicts), len(g_dicts)), dtype=np.float32)
    for i, q in enumerate(q_dicts):
        for j, g in enumerate(g_dicts):
            m[i, j] = compute_attribute_similarity(q, g) or 0.0
    return m


def combine(mats, w):
    """Weighted sum over the factors present in `w`, re-normalised to sum to 1."""
    total = sum(w.values())
    out = 0.0
    for k, wk in w.items():
        if wk > 0:
            out = out + (wk / total) * mats[k]
    return out


def retrieval_metrics(score, truth):
    ranks = []
    for q in range(score.shape[0]):
        s_true = score[q, truth[q]]
        better_or_tied = np.sum(score[q] >= s_true) - 1  # pessimistic ties
        ranks.append(int(better_or_tied) + 1)
    ranks = np.asarray(ranks)
    out = {"MRR": float(np.mean(1.0 / ranks)), "n_queries": int(len(ranks))}
    for k in KS:
        hit = float(np.mean(ranks <= k))
        out[f"R@{k}"] = hit
        out[f"P@{k}"] = hit / k  # exactly one relevant item per query
    return out


def simplex_grid(step=0.05, n=3):
    units = int(round(1 / step))
    for combo in itertools.product(range(units + 1), repeat=n - 1):
        if sum(combo) <= units:
            yield tuple(c * step for c in combo) + ((units - sum(combo)) * step,)


def tune(mats, truth):
    init = {k: INITIAL_WEIGHTS[k] for k in FACTORS}
    s = sum(init.values())
    init_n = np.array([init[k] / s for k in FACTORS])
    best = None
    for combo in simplex_grid():
        if sum(combo) == 0:
            continue
        w = dict(zip(FACTORS, combo))
        m = retrieval_metrics(combine(mats, w), truth)
        dist = float(np.abs(np.array(combo) - init_n).sum())
        key = (round(m["MRR"], 6), round(m["R@1"], 6), -dist)
        if best is None or key > best[0]:
            best = (key, w, m)
    return best[1], best[2]


def split_mats(idx_q, idx_g, full):
    return {k: v[np.ix_(idx_q, idx_g)] for k, v in full.items()}


# ----------------------------------------------------------------------------
# Main
# ----------------------------------------------------------------------------
def main():
    torch.manual_seed(SEED)
    np.random.seed(SEED)
    items, splits = load_items()

    mgr = get_model_manager()
    if not (mgr.load_clip() and mgr.load_sbert()):
        sys.exit(f"Model load failed: {mgr.clip_error or ''} {mgr.sbert_error or ''}")
    print(f"Models loaded on {mgr.device}. Embedding images...")

    ids = sorted(items)
    lost_ids = [i for i in ids if items[i]["role"] == "lost"]
    found_ids = [i for i in ids if items[i]["role"] == "found"]
    group_to_found = {items[i]["physical_group_id"]: n for n, i in enumerate(found_ids)}
    truth_all = np.array([group_to_found[items[i]["physical_group_id"]] for i in lost_ids])

    img_path = lambda i: DATASET / items[i]["image_path"]  # noqa: E731
    lost_img = embed_images([img_path(i) for i in lost_ids], mgr)
    found_img = {
        "as_provided": embed_images([img_path(i) for i in found_ids], mgr),
        "hard": embed_images([img_path(i) for i in found_ids], mgr, perturb=hard_transform()),
    }
    lost_txt = embed_texts([items[i]["description"] for i in lost_ids], mgr)
    found_txt = embed_texts([items[i]["description"] for i in found_ids], mgr)
    attr = attribute_matrix(
        [as_item_dict(items[i]) for i in lost_ids], [as_item_dict(items[i]) for i in found_ids]
    )

    pos_l = {i: n for n, i in enumerate(lost_ids)}
    pos_f = {i: n for n, i in enumerate(found_ids)}

    def split_indices(name):
        q = [pos_l[i] for i in splits[name] if i in pos_l]
        g = [pos_f[i] for i in splits[name] if i in pos_f]
        return np.array(q), np.array(g)

    def local_truth(q, g):
        lookup = {int(gi): n for n, gi in enumerate(g)}
        return np.array([lookup[int(truth_all[qi])] for qi in q])

    init_w = {k: INITIAL_WEIGHTS[k] for k in FACTORS}
    configs_fixed = {
        "Image only (OpenCLIP)": {"visual": 1.0},
        "Text only (S-BERT)": {"textual": 1.0},
        "Attributes only": {"attribute": 1.0},
        "Image + Text": {"visual": 1.0, "textual": 1.0},
        "Multimodal (initial weights)": init_w,
    }

    report = {"protocol": __doc__.strip().split("\n\n")[1], "settings": {}}
    table_rows = []

    for setting in ("as_provided", "hard"):
        vis = lost_img @ found_img[setting].T
        txt = lost_txt @ found_txt.T
        full = {"visual": vis, "textual": np.clip(txt, 0, 1), "attribute": attr}
        full["visual"] = np.clip(full["visual"], 0, 1)

        vq, vg = split_indices("validation")
        tq, tg = split_indices("test")
        val_mats = split_mats(vq, vg, full)
        test_mats = split_mats(tq, tg, full)
        val_truth, test_truth = local_truth(vq, vg), local_truth(tq, tg)

        tuned_w, tuned_val = tune(val_mats, val_truth)
        tuned_total = sum(tuned_w.values())
        tuned_norm = {k: round(v / tuned_total, 4) for k, v in tuned_w.items()}

        configs = dict(configs_fixed)
        configs["Multimodal (tuned on validation)"] = tuned_w

        setting_out = {"tuned_weights_normalised": tuned_norm, "validation_tuned": tuned_val, "test": {}}
        for name, w in configs.items():
            m = retrieval_metrics(combine(test_mats, w), test_truth)
            setting_out["test"][name] = m
            table_rows.append({"setting": setting, "configuration": name, **{k: round(v, 4) for k, v in m.items()}})
        # Harder open-set check: all 250 lost queries vs the full 250-item found
        # gallery (no weights are trained on this data; tuned weights come from
        # the validation split only).
        all_q, all_g = np.arange(len(lost_ids)), np.arange(len(found_ids))
        full_truth = local_truth(all_q, all_g)
        setting_out["full_gallery_250"] = {}
        for name, w in configs.items():
            m = retrieval_metrics(combine(full, w), full_truth)
            setting_out["full_gallery_250"][name] = m
            table_rows.append(
                {"setting": f"{setting}_full250", "configuration": name, **{k: round(v, 4) for k, v in m.items()}}
            )
        report["settings"][setting] = setting_out

        print(f"\n=== {setting}  (test: {len(tq)} queries vs {len(tg)} found items) ===")
        print(f"tuned weights (visual/textual/attribute): {tuned_norm}")
        for name, m in setting_out["test"].items():
            print(f"  {name:34s} R@1={m['R@1']:.3f} R@3={m['R@3']:.3f} R@5={m['R@5']:.3f} P@5={m['P@5']:.3f} MRR={m['MRR']:.3f}")
        print(f"--- {setting}: FULL gallery, 250 queries vs 250 found items ---")
        for name, m in setting_out["full_gallery_250"].items():
            print(f"  {name:34s} R@1={m['R@1']:.3f} R@5={m['R@5']:.3f} R@10={m['R@10']:.3f} P@5={m['P@5']:.3f} MRR={m['MRR']:.3f}")

    RESULTS.mkdir(parents=True, exist_ok=True)
    with open(RESULTS / "real_evaluation.json", "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2)
    with open(RESULTS / "real_evaluation.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=list(table_rows[0].keys()))
        w.writeheader()
        w.writerows(table_rows)

    try:
        import matplotlib

        matplotlib.use("Agg")
        import matplotlib.pyplot as plt

        GRAPHS.mkdir(parents=True, exist_ok=True)
        fig, axes = plt.subplots(1, 2, figsize=(13, 4.6), sharey=True)
        for ax, setting, title in zip(axes, ("as_provided", "hard"), ("Found photo as provided", "Found photo re-perturbed (hard)")):
            data = report["settings"][setting]["full_gallery_250"]
            names = list(data)
            ax.bar(range(len(names)), [data[n]["MRR"] for n in names], color="#45B58A")
            ax.set_xticks(range(len(names)))
            ax.set_xticklabels(names, rotation=30, ha="right", fontsize=8)
            ax.set_title(title + " - 250 queries vs 250 found")
            ax.set_ylim(0, 1.05)
            ax.grid(axis="y", alpha=0.3)
        axes[0].set_ylabel("MRR (full gallery)")
        fig.tight_layout()
        fig.savefig(GRAPHS / "ablation_mrr.png", dpi=150)
        print(f"\nSaved graph: {GRAPHS / 'ablation_mrr.png'}")
    except Exception as e:  # graph is optional
        print(f"(graph skipped: {e})")

    print(f"Saved: {RESULTS / 'real_evaluation.json'} and real_evaluation.csv")


if __name__ == "__main__":
    main()
