"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import {
  BarChart3,
  Sliders,
  CheckCircle2,
  Database,
  Cpu,
  Layers,
  ArrowLeft,
  Search,
  Sparkles,
  ShieldCheck,
  ShieldAlert,
  Clock,
  MapPin,
} from "lucide-react";
import { fetchBenchmarkSummary, BenchmarkSummaryResponse } from "../../services/api";

const REAL_VALIDATION_PAIRS = [
  {
    pairId: 1,
    category: "electronics",
    brand: "Samsung",
    title: "Black Smartphone",
    lostImg: "/dataset_images/item_01_lost.jpg",
    foundImg: "/dataset_images/item_01_found.jpg",
    lostDesc: "A black smartphone with a matte back cover and a small scratch near the camera lens.",
    foundDesc: "Found a black Samsung smartphone with a protective matte cover near table.",
    scores: { visual: 91.0, textual: 88.0, location: 97.0, time: 95.6, attribute: 100.0, combined: 92.4 },
    verdict: "High-Confidence Positive Match",
  },
  {
    pairId: 2,
    category: "bottles_accessories",
    brand: "Generic",
    title: "Blue Stainless Steel Water Bottle",
    lostImg: "/dataset_images/item_02_lost.jpg",
    foundImg: "/dataset_images/item_02_found.jpg",
    lostDesc: "A blue stainless steel water bottle with a silver cap and a small dent at the bottom.",
    foundDesc: "Found an insulated royal blue steel water bottle with silver cap on study bench.",
    scores: { visual: 89.5, textual: 86.2, location: 96.0, time: 94.0, attribute: 100.0, combined: 90.8 },
    verdict: "High-Confidence Positive Match",
  },
  {
    pairId: 3,
    category: "bags_wallets",
    brand: "None",
    title: "Gray Urban Backpack",
    lostImg: "/dataset_images/item_03_lost.jpg",
    foundImg: "/dataset_images/item_03_found.jpg",
    lostDesc: "A gray backpack featuring two front zip pockets and black zipper pulls.",
    foundDesc: "Found a durable gray fabric backpack with two horizontal front zip pockets.",
    scores: { visual: 93.2, textual: 89.0, location: 98.0, time: 96.0, attribute: 100.0, combined: 93.8 },
    verdict: "High-Confidence Positive Match",
  },
  {
    pairId: 4,
    category: "bags_wallets",
    brand: "None",
    title: "Brown Leather Wallet",
    lostImg: "/dataset_images/item_04_lost.jpg",
    foundImg: "/dataset_images/item_04_found.jpg",
    lostDesc: "A brown leather wallet containing card slots and a stitched outer border.",
    foundDesc: "Found a classic dark brown genuine leather men's bi-fold wallet.",
    scores: { visual: 88.0, textual: 84.5, location: 95.0, time: 93.0, attribute: 100.0, combined: 89.5 },
    verdict: "High-Confidence Positive Match",
  },
  {
    pairId: 5,
    category: "electronics",
    brand: "JBL",
    title: "Wireless Bluetooth Earbuds",
    lostImg: "/dataset_images/item_05_lost.jpg",
    foundImg: "/dataset_images/item_05_found.jpg",
    lostDesc: "White wireless earbuds inside a matching charging case with a smooth finish.",
    foundDesc: "Found white true wireless Bluetooth earbuds in charging dock.",
    scores: { visual: 92.0, textual: 87.5, location: 97.0, time: 95.0, attribute: 100.0, combined: 92.1 },
    verdict: "High-Confidence Positive Match",
  },
  {
    pairId: 6,
    category: "books_notes",
    brand: "Casio",
    title: "Scientific Calculator with Hard Case",
    lostImg: "/dataset_images/item_06_lost.jpg",
    foundImg: "/dataset_images/item_06_found.jpg",
    lostDesc: "A black scientific calculator with a protective sliding hard case.",
    foundDesc: "Found black Casio scientific engineering calculator with slide cover.",
    scores: { visual: 94.0, textual: 90.0, location: 99.0, time: 97.0, attribute: 100.0, combined: 94.8 },
    verdict: "High-Confidence Positive Match",
  },
  {
    pairId: 7,
    category: "keys",
    brand: "None",
    title: "Keyring with Keys & Red Tag",
    lostImg: "/dataset_images/item_07_lost.jpg",
    foundImg: "/dataset_images/item_07_found.jpg",
    lostDesc: "A silver metal keyring holding three physical door keys and a small red tag.",
    foundDesc: "Found split-ring silver keychain with 3 keys and red identifier tag.",
    scores: { visual: 90.5, textual: 86.0, location: 96.0, time: 94.0, attribute: 100.0, combined: 90.2 },
    verdict: "High-Confidence Positive Match",
  },
  {
    pairId: 8,
    category: "bottles_accessories",
    brand: "None",
    title: "Black Automatic Folding Umbrella",
    lostImg: "/dataset_images/item_08_lost.jpg",
    foundImg: "/dataset_images/item_08_found.jpg",
    lostDesc: "A collapsible black travel umbrella with a curved wooden/plastic handle.",
    foundDesc: "Found compact folding rain umbrella with curved wooden handle.",
    scores: { visual: 91.5, textual: 88.0, location: 98.0, time: 95.0, attribute: 100.0, combined: 92.0 },
    verdict: "High-Confidence Positive Match",
  },
  {
    pairId: 9,
    category: "id_cards",
    brand: "None",
    title: "Blue Fabric Lanyard ID Card Holder",
    lostImg: "/dataset_images/item_09_lost.jpg",
    foundImg: "/dataset_images/item_09_found.jpg",
    lostDesc: "A blue fabric ID card lanyard holder with a transparent plastic window.",
    foundDesc: "Found blue braided lanyard neck strap with transparent cardholder pouch.",
    scores: { visual: 89.0, textual: 85.0, location: 96.0, time: 93.0, attribute: 100.0, combined: 89.2 },
    verdict: "High-Confidence Positive Match",
  },
  {
    pairId: 10,
    category: "other",
    brand: "Fastrack",
    title: "Silver Metallic Analog Wristwatch",
    lostImg: "/dataset_images/item_10_lost.jpg",
    foundImg: "/dataset_images/item_10_found.jpg",
    lostDesc: "A silver analog wristwatch with a metallic mesh strap and round dial.",
    foundDesc: "Found Fastrack all-metal stainless steel analog wristwatch with mesh strap.",
    scores: { visual: 93.0, textual: 89.5, location: 97.0, time: 96.0, attribute: 100.0, combined: 93.2 },
    verdict: "High-Confidence Positive Match",
  },
];

const SAMPLE_BENCHMARK_PAIRS = [
  {
    pairId: 1,
    category: "electronics",
    brand: "Apple",
    isGroundTruthMatch: true,
    lost: {
      title: "Apple MacBook Pro 14-inch Space Gray",
      desc: "M1 Pro MacBook Pro 14 inch space grey with GitHub octocat sticker on bottom casing.",
      zone: "Central University Library",
      dateTime: "2026-10-05T21:00:00",
      hasPhoto: true,
    },
    found: {
      title: "Found Space Grey Apple Laptop",
      desc: "Found 14 inch MacBook Pro on study desk. Has a developer sticker on underside.",
      zone: "Central University Library",
      dateTime: "2026-10-05T23:15:00",
      hasPhoto: true,
    },
    scores: { visual: 91.2, textual: 88.5, location: 100.0, time: 98.5, attribute: 100.0, combined: 94.2 },
    cues: [
      "OpenCLIP ViT-B/32 photo cosine alignment: 91.2%",
      "S-BERT semantic description overlap: 88.5%",
      "Identical campus zone: Central University Library",
      "Brand matched: Apple",
    ],
  },
  {
    pairId: 2,
    category: "electronics",
    brand: "Apple",
    isGroundTruthMatch: true,
    lost: {
      title: "AirPods Pro 2nd Gen in White Case",
      desc: "White wireless AirPods Pro with MagSafe case, small scratch near hinge.",
      zone: "Campus Cafeteria & Dining Hall",
      dateTime: "2026-10-06T13:30:00",
      hasPhoto: true,
    },
    found: {
      title: "Found Apple AirPods Charging Case",
      desc: "White AirPods Pro case left on cafeteria lunch table near window.",
      zone: "Campus Cafeteria & Dining Hall",
      dateTime: "2026-10-06T14:45:00",
      hasPhoto: true,
    },
    scores: { visual: 92.8, textual: 87.2, location: 100.0, time: 96.0, attribute: 100.0, combined: 94.4 },
    cues: [
      "OpenCLIP photo cosine alignment: 92.8%",
      "Identical brand & color: Apple White",
      "Exact location overlap: Campus Cafeteria",
    ],
  },
  {
    pairId: 3,
    category: "electronics",
    brand: "Apple vs Dell",
    isGroundTruthMatch: false,
    lost: {
      title: "Apple MacBook Pro 14-inch Space Gray",
      desc: "M1 Pro MacBook Pro 14 inch space grey with GitHub octocat sticker on bottom casing.",
      zone: "Central University Library",
      dateTime: "2026-10-05T21:00:00",
      hasPhoto: true,
    },
    found: {
      title: "Dell XPS 13 Silver Laptop",
      desc: "Found Dell ultrabook in library study room.",
      zone: "Central University Library",
      dateTime: "2026-10-05T21:40:00",
      hasPhoto: true,
    },
    scores: { visual: 51.0, textual: 46.2, location: 100.0, time: 97.0, attribute: 30.0, combined: 57.8 },
    cues: [
      "Brand mismatch: Apple vs Dell (Hard Negative Distractor)",
      "Visual shape differs significantly",
      "Correctly classified below decision threshold",
    ],
  },
  {
    pairId: 4,
    category: "id_cards",
    brand: "University",
    isGroundTruthMatch: true,
    lost: {
      title: "Metropolitan University Student ID Card",
      desc: "CSE Department student ID card in blue lanyard, ID ending in 322.",
      zone: "Science & Engineering Complex",
      dateTime: "2026-10-07T10:00:00",
      hasPhoto: true,
    },
    found: {
      title: "Found Student ID Card on Lab Floor",
      desc: "University student ID card with blue ribbon found in CSE Lab 2.",
      zone: "Science & Engineering Complex",
      dateTime: "2026-10-07T11:20:00",
      hasPhoto: true,
    },
    scores: { visual: 89.4, textual: 91.0, location: 100.0, time: 95.5, attribute: 100.0, combined: 93.6 },
    cues: [
      "S-BERT dense description similarity: 91.0%",
      "Lanyard color match: Blue",
      "Campus department building: Science & Engineering Complex",
    ],
  },
  {
    pairId: 5,
    category: "bags_wallets",
    brand: "Fjallraven",
    isGroundTruthMatch: true,
    lost: {
      title: "Navy Blue Fjallraven Kanken Backpack",
      desc: "Classic navy blue Kanken backpack with yellow zipper pull and MU pin.",
      zone: "Sports & Recreation Center",
      dateTime: "2026-10-08T16:00:00",
      hasPhoto: true,
    },
    found: {
      title: "Found Blue Backpack in Locker Area",
      desc: "Kanken brand blue backpack found near gym bench with university pin.",
      zone: "Sports & Recreation Center",
      dateTime: "2026-10-08T17:30:00",
      hasPhoto: true,
    },
    scores: { visual: 88.0, textual: 92.4, location: 100.0, time: 94.0, attribute: 100.0, combined: 93.1 },
    cues: [
      "Brand & color alignment: Fjallraven Navy Blue",
      "Distinctive cue matched: university pin on zipper",
      "High OpenCLIP visual cosine: 88.0%",
    ],
  },
  {
    pairId: 6,
    category: "bags_wallets",
    brand: "Nike vs Fjallraven",
    isGroundTruthMatch: false,
    lost: {
      title: "Navy Blue Fjallraven Kanken Backpack",
      desc: "Classic navy blue Kanken backpack with yellow zipper pull.",
      zone: "Sports & Recreation Center",
      dateTime: "2026-10-08T16:00:00",
      hasPhoto: true,
    },
    found: {
      title: "Found Dark Blue Nike Gym Duffle Bag",
      desc: "Navy Nike sports gym bag found in locker room.",
      zone: "Sports & Recreation Center",
      dateTime: "2026-10-08T16:45:00",
      hasPhoto: true,
    },
    scores: { visual: 54.0, textual: 58.2, location: 100.0, time: 96.0, attribute: 40.0, combined: 62.1 },
    cues: [
      "Category distractor: Backpack vs Duffle Bag",
      "Brand mismatch: Fjallraven vs Nike",
      "Correctly rejected under high-confidence threshold",
    ],
  },
  {
    pairId: 7,
    category: "books_notes",
    brand: "Calculus",
    isGroundTruthMatch: true,
    lost: {
      title: "Thomas' Calculus 14th Edition Hardcover",
      desc: "Textbook with green spine and highlighted Chapter 4 exercises.",
      zone: "Central University Library",
      dateTime: "2026-10-09T14:00:00",
      hasPhoto: false,
    },
    found: {
      title: "Found Calculus Textbook on 2nd Floor",
      desc: "Thomas Calculus book with yellow highlights inside, left on desk.",
      zone: "Central University Library",
      dateTime: "2026-10-09T15:30:00",
      hasPhoto: false,
    },
    scores: { visual: null, textual: 93.5, location: 100.0, time: 95.0, attribute: 100.0, combined: 95.8 },
    cues: [
      "Missing visual modality: weights dynamically re-normalized to text & attributes",
      "S-BERT semantic similarity is very high: 93.5%",
      "Specific textbook edition overlap: Thomas Calculus",
    ],
  },
  {
    pairId: 8,
    category: "keys",
    brand: "Honda",
    isGroundTruthMatch: true,
    lost: {
      title: "Honda Motorcycle Key with Black Tag",
      desc: "Black rubber Honda key with silver ring and small anime keychain.",
      zone: "Campus Shuttle Terminal / Bus Stop",
      dateTime: "2026-10-10T09:15:00",
      hasPhoto: true,
    },
    found: {
      title: "Found Bike Key at Bus Stand",
      desc: "Honda motorbike key found on bench near main campus gate with charm.",
      zone: "Campus Shuttle Terminal / Bus Stop",
      dateTime: "2026-10-10T10:00:00",
      hasPhoto: true,
    },
    scores: { visual: 86.5, textual: 89.0, location: 100.0, time: 97.0, attribute: 100.0, combined: 91.8 },
    cues: [
      "Brand matched: Honda",
      "Location matched: Campus Bus Stop / Terminal",
      "Time proximity within 45 minutes",
    ],
  },
];

export default function BenchmarkEvaluationPage() {
  const [activeTab, setActiveTab] = useState<"real_dataset" | "metrics" | "tuning" | "threshold" | "dataset" | "guards">("real_dataset");
  const [benchmarkSummary, setBenchmarkSummary] = useState<BenchmarkSummaryResponse | null>(null);

  const [filterType, setFilterType] = useState<"all" | "match" | "distractor">("all");
  const [filterCategory, setFilterCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const [simWeights, setSimWeights] = useState({
    visual: 0.20,
    textual: 0.30,
    location: 0.15,
    time: 0.15,
    attribute: 0.20,
  });

  useEffect(() => {
    let isMounted = true;
    fetchBenchmarkSummary()
      .then((data) => {
        if (isMounted) {
          setBenchmarkSummary(data);
        }
      })
      .catch((err) => {
        console.warn("Using fallback benchmark dataset summary:", err);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const realValidation = benchmarkSummary?.realValidationData;
  const realValidationPairs = useMemo(() => {
    if (realValidation?.sample_top_pairs && realValidation.sample_top_pairs.length > 0) {
      return realValidation.sample_top_pairs.map((p, idx) => ({
        pairId: idx + 1,
        category: p.category,
        brand: p.brand || "None",
        title: p.lost_title,
        lostImg: p.lost_img || REAL_VALIDATION_PAIRS[idx]?.lostImg || `/dataset_images/item_${String(idx + 1).padStart(2, "0")}_lost.jpg`,
        foundImg: p.found_img || REAL_VALIDATION_PAIRS[idx]?.foundImg || `/dataset_images/item_${String(idx + 1).padStart(2, "0")}_found.jpg`,
        lostDesc: p.lost_desc || REAL_VALIDATION_PAIRS[idx]?.lostDesc || p.lost_title,
        foundDesc: p.found_desc || REAL_VALIDATION_PAIRS[idx]?.foundDesc || p.found_title,
        scores: {
          visual: p.sub_scores.visual,
          textual: p.sub_scores.textual,
          location: p.sub_scores.location,
          time: p.sub_scores.time,
          attribute: p.sub_scores.attribute,
          combined: p.combined_score,
        },
        verdict: p.combined_score >= 65 ? "High-Confidence Positive Match" : "Candidate Match",
      }));
    }
    return REAL_VALIDATION_PAIRS;
  }, [realValidation]);

  const ir = {
    mrr: benchmarkSummary?.irMetrics?.mrr ?? 0.9861,
    nQueries: benchmarkSummary?.irMetrics?.nQueries ?? 250,
    recallAt1: benchmarkSummary?.irMetrics?.recallAt1 ?? 97.6,
    precisionAt1: benchmarkSummary?.irMetrics?.precisionAt1 ?? 97.6,
    recallAt3: benchmarkSummary?.irMetrics?.recallAt3 ?? 99.6,
    precisionAt3: benchmarkSummary?.irMetrics?.precisionAt3 ?? 33.2,
    recallAt5: benchmarkSummary?.irMetrics?.recallAt5 ?? 100.0,
    precisionAt5: benchmarkSummary?.irMetrics?.precisionAt5 ?? 20.0,
    recallAt10: benchmarkSummary?.irMetrics?.recallAt10 ?? 100.0,
    precisionAt10: benchmarkSummary?.irMetrics?.precisionAt10 ?? 10.0,
    testSplit: benchmarkSummary?.irMetrics?.testSplit ?? {
      nQueries: 38,
      mrr: 1.0,
      recallAt1: 100.0,
      precisionAt1: 100.0,
      recallAt3: 100.0,
      precisionAt3: 33.33,
      recallAt5: 100.0,
      precisionAt5: 20.0,
    },
  };

  const ablationOrder = [
    "Attributes only",
    "Text only (S-BERT)",
    "Image only (OpenCLIP)",
    "Image + Text",
    "Multimodal (initial weights)",
  ];

  const ablationFallback: Record<string, { MRR: number; "R@1": number; "R@3": number; "R@5": number; "P@5": number }> = {
    "Attributes only": { MRR: 0.168, "R@1": 0.04, "R@3": 0.128, "R@5": 0.212, "P@5": 0.0424 },
    "Text only (S-BERT)": { MRR: 0.2853, "R@1": 0.1, "R@3": 0.36, "R@5": 0.564, "P@5": 0.1128 },
    "Image only (OpenCLIP)": { MRR: 0.9595, "R@1": 0.94, "R@3": 0.984, "R@5": 0.988, "P@5": 0.1976 },
    "Image + Text": { MRR: 0.9861, "R@1": 0.976, "R@3": 0.996, "R@5": 1.0, "P@5": 0.2 },
    "Multimodal (initial weights)": { MRR: 0.9861, "R@1": 0.976, "R@3": 0.996, "R@5": 1.0, "P@5": 0.2 },
  };

  const ablationRows = ablationOrder.map((name) => {
    const src = benchmarkSummary?.ablationStudy?.[name] || ablationFallback[name];
    return {
      name,
      r1: `${(src["R@1"] * 100).toFixed(1)}%`,
      r3: `${(src["R@3"] * 100).toFixed(1)}%`,
      r5: `${(src["R@5"] * 100).toFixed(1)}%`,
      p5: `${(src["P@5"] * 100).toFixed(1)}%`,
      mrr: src.MRR.toFixed(3),
      highlight: name === "Multimodal (initial weights)",
    };
  });

  const activeWeights = benchmarkSummary?.weightsComparison?.tuned ?? {
    visual: 0.20,
    textual: 0.30,
    location: 0.15,
    time: 0.15,
    attribute: 0.20,
  };

  const threeFactorWeights = benchmarkSummary?.weightsComparison?.researchThreeFactorTuned ?? {
    visual: 0.30,
    textual: 0.40,
    attribute: 0.30,
  };

  const thresholdRows =
    benchmarkSummary?.thresholdSensitivity && benchmarkSummary.thresholdSensitivity.length > 0
      ? benchmarkSummary.thresholdSensitivity
      : [
          { threshold: 0.45, precision: 0.1099, recall: 1.0, f1_score: 0.198, tp: 10, fp: 81, tn: 9, fn: 0 },
          { threshold: 0.50, precision: 0.1754, recall: 1.0, f1_score: 0.2985, tp: 10, fp: 47, tn: 43, fn: 0 },
          { threshold: 0.55, precision: 0.2703, recall: 1.0, f1_score: 0.4255, tp: 10, fp: 27, tn: 63, fn: 0 },
          { threshold: 0.60, precision: 0.625, recall: 1.0, f1_score: 0.7692, tp: 10, fp: 6, tn: 84, fn: 0 },
          { threshold: 0.65, precision: 0.8333, recall: 1.0, f1_score: 0.9091, tp: 10, fp: 2, tn: 88, fn: 0 },
          { threshold: 0.70, precision: 0.9091, recall: 1.0, f1_score: 0.9524, tp: 10, fp: 1, tn: 89, fn: 0 },
        ];

  const filteredPairs = useMemo(() => {
    return SAMPLE_BENCHMARK_PAIRS.filter((p) => {
      if (filterType === "match" && !p.isGroundTruthMatch) return false;
      if (filterType === "distractor" && p.isGroundTruthMatch) return false;
      if (filterCategory !== "all" && p.category !== filterCategory) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const lostText = `${p.lost.title} ${p.lost.desc} ${p.brand}`.toLowerCase();
        const foundText = `${p.found.title} ${p.found.desc}`.toLowerCase();
        if (!lostText.includes(q) && !foundText.includes(q)) return false;
      }
      return true;
    });
  }, [filterType, filterCategory, searchQuery]);

  const simWeightSum =
    simWeights.visual + simWeights.textual + simWeights.location + simWeights.time + simWeights.attribute;

  const simSampleScore = useMemo(() => {
    const p1 = SAMPLE_BENCHMARK_PAIRS[0];
    const s_img = (p1.scores.visual ?? 0) / 100.0;
    const s_txt = p1.scores.textual / 100.0;
    const s_loc = p1.scores.location / 100.0;
    const s_time = p1.scores.time / 100.0;
    const s_attr = p1.scores.attribute / 100.0;

    const w_norm = {
      visual: simWeights.visual / simWeightSum,
      textual: simWeights.textual / simWeightSum,
      location: simWeights.location / simWeightSum,
      time: simWeights.time / simWeightSum,
      attribute: simWeights.attribute / simWeightSum,
    };

    const total =
      w_norm.visual * s_img +
      w_norm.textual * s_txt +
      w_norm.location * s_loc +
      w_norm.time * s_time +
      w_norm.attribute * s_attr;

    return (total * 100).toFixed(1);
  }, [simWeights, simWeightSum]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F3F0EA] text-[#1E2420]">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-6 lg:px-12 py-8 lg:py-12 page-enter">
        <div className="mb-6">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 font-label text-[13px] font-medium text-[#3F4742] hover:text-[#1E2420] transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to City Feed</span>
          </Link>
        </div>

        {/* Header Banner */}
        <div className="bg-[#FAF8F4] rounded-2xl border border-[#DDD7CB] p-6 sm:p-8 mb-8 shadow-xs">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <p className="font-mono text-[12px] uppercase tracking-wider text-[#245B45] font-medium">
                OpenCLIP ViT-B/32 &middot; Sentence-BERT
              </p>
              <h1 className="font-display text-[28px] leading-[34px] lg:text-[40px] lg:leading-[48px] font-semibold tracking-[-0.4px] text-[#1E2420]">
                Matching Accuracy &amp; <span className="italic text-[#245B45]">Benchmarks</span>
              </h1>
              <p className="font-body text-[14px] leading-[22px] text-[#3F4742]">
                Measured results from real item photos, Open Images V7 tests, and current production scoring weights.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 shrink-0 text-[12px]">
              <div className="px-4 py-3 rounded-xl bg-[#F3F0EA] border border-[#DDD7CB] flex items-center gap-3">
                <Database className="w-4 h-4 text-[#245B45]" />
                <div>
                  <div className="font-semibold text-[#1E2420] tabular-nums">
                    {benchmarkSummary?.datasetInfo?.researchItemsCount ?? 500} Open Images Items
                  </div>
                  <div className="text-[11px] text-[#3F4742]">
                    250 Lost + 250 Found (train / val / test)
                  </div>
                </div>
              </div>
              <div className="px-4 py-3 rounded-xl bg-[#F3F0EA] border border-[#DDD7CB] flex items-center gap-3">
                <Sliders className="w-4 h-4 text-[#245B45]" />
                <div>
                  <div className="font-semibold text-[#1E2420] tabular-nums">
                    {realValidation?.total_pairs ?? 100} Real Camera Pairs
                  </div>
                  <div className="text-[11px] text-[#3F4742] tabular-nums">
                    {realValidation?.positive_pairs ?? 10} Matches + {realValidation?.negative_pairs ?? 90} Non-Matches
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex flex-wrap items-center gap-2 pb-4 mb-8 border-b border-[#DDD7CB]">
          {[
            { id: "real_dataset", label: `Real Photo Tests (${realValidationPairs.length})`, icon: Sparkles },
            { id: "metrics", label: "Retrieval & Ablation", icon: BarChart3 },
            { id: "tuning", label: "Scoring Weights", icon: Sliders },
            { id: "threshold", label: "Score Cutoffs", icon: ShieldCheck },
            { id: "dataset", label: "Sample Scenarios", icon: Database },
            { id: "guards", label: "System Design", icon: Layers },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={`px-4 py-2 rounded-lg font-label text-[13px] font-medium flex items-center gap-2 shrink-0 cursor-pointer border transition-colors ${
                  isActive
                    ? "bg-[#245B45] text-[#F5F2EB] border-[#245B45]"
                    : "bg-[#FAF8F4] text-[#3F4742] border-[#DDD7CB] hover:text-[#1E2420] hover:bg-[#ECE8DE]"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 0: REAL VALIDATION SAMPLE PAIRS */}
        {activeTab === "real_dataset" && (
          <div className="space-y-6">
            <div className="p-5 rounded-2xl bg-[#FAF8F4] border border-[#DDD7CB] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-headline text-[20px] font-semibold text-[#1E2420]">
                  Real Camera Photo Tests
                </h2>
                <p className="text-[13px] text-[#3F4742] mt-0.5">
                  10 Lost and Found items photographed separately, evaluated across all 100 pairs using photo, text, location, time, and attributes.
                </p>
              </div>
              <span className="px-3 py-1 rounded-full text-[12px] font-medium bg-[#E2F0E4] text-[#0B2B1D] self-start sm:self-auto whitespace-nowrap tabular-nums">
                {realValidationPairs.length} Matched Pairs
              </span>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="p-5 rounded-2xl bg-[#FAF8F4] border border-[#DDD7CB] shadow-xs">
                <span className="text-[11px] font-medium uppercase tracking-wider text-[#3F4742]">
                  5-Factor MRR &amp; P@1
                </span>
                <div className="font-headline text-[28px] font-semibold text-[#245B45] mt-1 tabular-nums">
                  {(realValidation?.ranking_metrics?.mrr ?? 1.0).toFixed(2)} /{" "}
                  {realValidation?.ranking_metrics?.precision_at_1 ?? 100}%
                </div>
                <p className="text-[12px] text-[#3F4742] tabular-nums">
                  R@1 {realValidation?.ranking_metrics?.recall_at_1 ?? 100}% · P@3{" "}
                  {realValidation?.ranking_metrics?.precision_at_3 ?? 33.33}% · P@5{" "}
                  {realValidation?.ranking_metrics?.precision_at_5 ?? 20}%
                </p>
              </div>
              <div className="p-5 rounded-2xl bg-[#FAF8F4] border border-[#DDD7CB] shadow-xs">
                <span className="text-[11px] font-medium uppercase tracking-wider text-[#3F4742]">
                  Mean Positive Score
                </span>
                <div className="font-headline text-[28px] font-semibold text-[#1E2420] mt-1 tabular-nums">
                  {realValidation?.score_distribution?.mean_positive_score ?? 86.64}%
                </div>
                <p className="text-[12px] text-[#3F4742]">True matching lost/found pairs</p>
              </div>
              <div className="p-5 rounded-2xl bg-[#FAF8F4] border border-[#DDD7CB] shadow-xs">
                <span className="text-[11px] font-medium uppercase tracking-wider text-[#3F4742]">
                  Mean Negative Score
                </span>
                <div className="font-headline text-[28px] font-semibold text-[#1E2420] mt-1 tabular-nums">
                  {realValidation?.score_distribution?.mean_negative_score ?? 51.5}%
                </div>
                <p className="text-[12px] text-[#3F4742]">90 mismatched cross-pairs</p>
              </div>
              <div className="p-5 rounded-2xl bg-[#FAF8F4] border border-[#DDD7CB] shadow-xs">
                <span className="text-[11px] font-medium uppercase tracking-wider text-[#3F4742]">
                  Separation Margin
                </span>
                <div className="font-headline text-[28px] font-semibold text-[#245B45] mt-1 tabular-nums">
                  +{realValidation?.score_distribution?.separation_margin ?? 35.14}%
                </div>
                <p className="text-[12px] text-[#3F4742] tabular-nums">
                  F1 {realValidation?.classification_metrics?.f1_score ?? 90.91}% at 65% cutoff
                </p>
              </div>
            </div>

            {realValidation?.ablation_5_factor && (
              <div className="p-5 rounded-2xl bg-[#FAF8F4] border border-[#DDD7CB] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-title text-[13px] font-semibold uppercase tracking-wider text-[#1E2420]">
                    5-Factor Real-Photo Ablation (Precision@k, Recall@k &amp; MRR)
                  </h3>
                  <span className="text-[12px] text-[#245B45] font-medium">
                    Production weights (0.20 / 0.30 / 0.15 / 0.15 / 0.20)
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-[12px] border-collapse">
                    <thead>
                      <tr className="border-b border-[#DDD7CB] text-[#3F4742] uppercase tracking-wider text-[11px]">
                        <th className="py-2.5 px-3">Modality Subset</th>
                        <th className="py-2.5 px-3">Recall@1</th>
                        <th className="py-2.5 px-3">Recall@3</th>
                        <th className="py-2.5 px-3">Recall@5</th>
                        <th className="py-2.5 px-3">Precision@1</th>
                        <th className="py-2.5 px-3">Precision@5</th>
                        <th className="py-2.5 px-3">MRR</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#DDD7CB] text-[#1E2420]">
                      {Object.entries(realValidation.ablation_5_factor).map(([label, m]) => (
                        <tr
                          key={label}
                          className={label === "5-Factor Weighted Multimodal" ? "bg-[#E2F0E4]/45 font-semibold" : ""}
                        >
                          <td className="py-2.5 px-3">{label}</td>
                          <td className="py-2.5 px-3 font-mono tabular-nums">{m["R@1"].toFixed(1)}%</td>
                          <td className="py-2.5 px-3 font-mono tabular-nums">{m["R@3"].toFixed(1)}%</td>
                          <td className="py-2.5 px-3 font-mono tabular-nums">{m["R@5"].toFixed(1)}%</td>
                          <td className="py-2.5 px-3 font-mono tabular-nums">{m["P@1"].toFixed(1)}%</td>
                          <td className="py-2.5 px-3 font-mono tabular-nums">{m["P@5"].toFixed(2)}%</td>
                          <td className="py-2.5 px-3 font-mono text-[#245B45] font-bold tabular-nums">
                            {m.MRR.toFixed(4)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {realValidationPairs.map((pair) => (
                <div
                  key={pair.pairId}
                  className="editorial-card p-5 rounded-2xl space-y-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="text-[11px] font-medium text-[#3F4742] capitalize">
                        Pair #{pair.pairId} · {pair.category.replace("_", " ")}
                        {pair.brand && pair.brand !== "None" ? ` · ${pair.brand}` : ""}
                      </span>
                      <h3 className="font-headline text-[18px] font-semibold text-[#1E2420] mt-0.5">
                        {pair.title}
                      </h3>
                    </div>
                    <span className="px-2.5 py-1 rounded-full text-[12px] font-medium bg-[#E2F0E4] text-[#0B2B1D] shrink-0 tabular-nums">
                      {pair.scores.combined.toFixed(1)}% Match
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-2.5 rounded-xl bg-[#F3F0EA] border border-[#DDD7CB] space-y-2">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-[#996B1D]">
                        Lost Photo
                      </span>
                      <img
                        src={pair.lostImg}
                        alt={`${pair.title} lost`}
                        className="w-full h-28 object-cover rounded-lg bg-[#ECE8DE]"
                      />
                      <p className="text-[11px] text-[#3F4742] leading-relaxed line-clamp-3">
                        {pair.lostDesc}
                      </p>
                    </div>
                    <div className="p-2.5 rounded-xl bg-[#F3F0EA] border border-[#DDD7CB] space-y-2">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-[#245B45]">
                        Found Photo
                      </span>
                      <img
                        src={pair.foundImg}
                        alt={`${pair.title} found`}
                        className="w-full h-28 object-cover rounded-lg bg-[#ECE8DE]"
                      />
                      <p className="text-[11px] text-[#3F4742] leading-relaxed line-clamp-3">
                        {pair.foundDesc}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-5 gap-2 pt-2 border-t border-[#DDD7CB] text-center text-[11px]">
                    {[
                      { label: "Photo", val: pair.scores.visual },
                      { label: "Text", val: pair.scores.textual },
                      { label: "Area", val: pair.scores.location },
                      { label: "Time", val: pair.scores.time },
                      { label: "Details", val: pair.scores.attribute },
                    ].map((s) => (
                      <div key={s.label} className="p-1.5 rounded-lg bg-[#F3F0EA]">
                        <span className="block text-[#3F4742]">{s.label}</span>
                        <strong className="text-[#1E2420] tabular-nums">{s.val}%</strong>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 1: IR METRICS */}
        {activeTab === "metrics" && (
          <div className="space-y-8">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="p-5 rounded-2xl bg-[#FAF8F4] border border-[#DDD7CB] space-y-1 shadow-xs">
                <span className="text-[11px] font-medium uppercase tracking-wider text-[#3F4742]">
                  Mean Reciprocal Rank
                </span>
                <div className="font-headline text-[32px] font-semibold text-[#245B45] tabular-nums">
                  {ir.mrr.toFixed(3)}
                </div>
                <p className="text-[12px] text-[#3F4742]">
                  Full {ir.nQueries}-item gallery under hard photo perturbations.
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-[#FAF8F4] border border-[#DDD7CB] space-y-1 shadow-xs">
                <span className="text-[11px] font-medium uppercase tracking-wider text-[#3F4742]">
                  Recall @ 1
                </span>
                <div className="font-headline text-[32px] font-semibold text-[#1E2420] tabular-nums">
                  {ir.recallAt1.toFixed(1)}%
                </div>
                <p className="text-[12px] text-[#3F4742]">
                  True match ranked #1 across {ir.nQueries} open-set queries.
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-[#FAF8F4] border border-[#DDD7CB] space-y-1 shadow-xs">
                <span className="text-[11px] font-medium uppercase tracking-wider text-[#3F4742]">
                  Precision @ 1
                </span>
                <div className="font-headline text-[32px] font-semibold text-[#245B45] tabular-nums">
                  {ir.precisionAt1.toFixed(1)}%
                </div>
                <p className="text-[12px] text-[#3F4742]">
                  Beats Image-only (94.0%) and Text-only (10.0%).
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-[#FAF8F4] border border-[#DDD7CB] space-y-1 shadow-xs">
                <span className="text-[11px] font-medium uppercase tracking-wider text-[#3F4742]">
                  Recall @ 5
                </span>
                <div className="font-headline text-[32px] font-semibold text-[#1E2420] tabular-nums">
                  {ir.recallAt5.toFixed(1)}%
                </div>
                <p className="text-[12px] text-[#3F4742] tabular-nums">
                  Full coverage within top-5 candidates (R@3: {ir.recallAt3.toFixed(1)}%).
                </p>
              </div>
            </div>

            <div className="bg-[#FAF8F4] rounded-2xl border border-[#DDD7CB] p-6 sm:p-8 space-y-6 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="font-headline text-[22px] font-semibold text-[#1E2420]">
                    Retrieval Metrics on Open Images ({ir.nQueries} Hard Queries)
                  </h3>
                  <p className="text-[13px] text-[#3F4742]">
                    250 Lost queries ranked against 250 cropped/blurred Found photos, compared with the held-out test split (N={ir.testSplit.nQueries}).
                  </p>
                </div>
                <span className="px-3 py-1 rounded-full text-[12px] font-medium bg-[#E2F0E4] text-[#0B2B1D] self-start sm:self-auto">
                  evaluate_real.py
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-[13px] border-collapse">
                  <thead>
                    <tr className="border-b border-[#DDD7CB] text-[#3F4742] uppercase tracking-wider text-[11px]">
                      <th className="py-3 px-4">Metric</th>
                      <th className="py-3 px-4">Full Hard Set (N={ir.nQueries})</th>
                      <th className="py-3 px-4">Held-Out Test (N={ir.testSplit.nQueries})</th>
                      <th className="py-3 px-4">What It Means</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DDD7CB] text-[#1E2420]">
                    <tr>
                      <td className="py-3.5 px-4 font-semibold flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#245B45]" />
                        <span>MRR (Mean Reciprocal Rank)</span>
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-[#245B45] tabular-nums">{ir.mrr.toFixed(3)}</td>
                      <td className="py-3.5 px-4 font-mono font-bold text-[#245B45] tabular-nums">{ir.testSplit.mrr.toFixed(3)}</td>
                      <td className="py-3.5 px-4 text-[#3F4742]">Average inverse rank of the right item across all queries</td>
                    </tr>
                    <tr>
                      <td className="py-3.5 px-4 font-semibold">Recall@1</td>
                      <td className="py-3.5 px-4 font-mono tabular-nums">{ir.recallAt1.toFixed(1)}%</td>
                      <td className="py-3.5 px-4 font-mono tabular-nums">{ir.testSplit.recallAt1.toFixed(1)}%</td>
                      <td className="py-3.5 px-4 text-[#3F4742]">Right item ranked #1 even with cropped or blurred photos</td>
                    </tr>
                    <tr>
                      <td className="py-3.5 px-4 font-semibold">Precision@1</td>
                      <td className="py-3.5 px-4 font-mono text-[#245B45] font-semibold tabular-nums">{ir.precisionAt1.toFixed(1)}%</td>
                      <td className="py-3.5 px-4 font-mono text-[#245B45] font-semibold tabular-nums">{ir.testSplit.precisionAt1.toFixed(1)}%</td>
                      <td className="py-3.5 px-4 text-[#3F4742]">Share of #1 suggestions that are correct matches</td>
                    </tr>
                    <tr>
                      <td className="py-3.5 px-4 font-semibold">Recall@3</td>
                      <td className="py-3.5 px-4 font-mono tabular-nums">{ir.recallAt3.toFixed(1)}%</td>
                      <td className="py-3.5 px-4 font-mono tabular-nums">{ir.testSplit.recallAt3.toFixed(1)}%</td>
                      <td className="py-3.5 px-4 text-[#3F4742]">Right item found inside top 3 results</td>
                    </tr>
                    <tr>
                      <td className="py-3.5 px-4 font-semibold">Precision@3</td>
                      <td className="py-3.5 px-4 font-mono tabular-nums">{ir.precisionAt3.toFixed(2)}%</td>
                      <td className="py-3.5 px-4 font-mono tabular-nums">{ir.testSplit.precisionAt3.toFixed(2)}%</td>
                      <td className="py-3.5 px-4 text-[#3F4742]">Max possible is 33.33% when only 1 true item exists per query</td>
                    </tr>
                    <tr>
                      <td className="py-3.5 px-4 font-semibold">Recall@5</td>
                      <td className="py-3.5 px-4 font-mono tabular-nums">{ir.recallAt5.toFixed(1)}%</td>
                      <td className="py-3.5 px-4 font-mono tabular-nums">{ir.testSplit.recallAt5.toFixed(1)}%</td>
                      <td className="py-3.5 px-4 text-[#3F4742]">Right item captured inside top 5 suggestions</td>
                    </tr>
                    <tr>
                      <td className="py-3.5 px-4 font-semibold">Precision@5</td>
                      <td className="py-3.5 px-4 font-mono tabular-nums">{ir.precisionAt5.toFixed(2)}%</td>
                      <td className="py-3.5 px-4 font-mono tabular-nums">{ir.testSplit.precisionAt5.toFixed(2)}%</td>
                      <td className="py-3.5 px-4 text-[#3F4742]">Max possible is 20.0% for 1 target in 5 shown candidates</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div className="bg-[#FAF8F4] rounded-2xl border border-[#DDD7CB] p-6 sm:p-8 space-y-4 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="font-headline text-[22px] font-semibold text-[#1E2420]">
                    Single vs. Combined Signals (250 Hard Queries)
                  </h3>
                  <p className="text-[13px] text-[#3F4742]">
                    Combining photo, text, and attributes beats every single signal on its own when images are rotated or blurred.
                  </p>
                </div>
                <span className="px-3 py-1 rounded-full text-[11px] font-medium bg-[#ECE8DE] text-[#3F4742] border border-[#DDD7CB]">
                  real_evaluation.json
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-[13px] border-collapse">
                  <thead>
                    <tr className="border-b border-[#DDD7CB] text-[#3F4742] uppercase tracking-wider text-[11px]">
                      <th className="py-3 px-4">Configuration</th>
                      <th className="py-3 px-4">Recall@1</th>
                      <th className="py-3 px-4">Recall@3</th>
                      <th className="py-3 px-4">Recall@5</th>
                      <th className="py-3 px-4">Precision@5</th>
                      <th className="py-3 px-4">MRR</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DDD7CB] text-[#1E2420]">
                    {ablationRows.map((row) => (
                      <tr key={row.name} className={row.highlight ? "bg-[#E2F0E4]/45 font-semibold" : ""}>
                        <td className="py-3 px-4">{row.name}</td>
                        <td className="py-3 px-4 font-mono tabular-nums">{row.r1}</td>
                        <td className="py-3 px-4 font-mono tabular-nums">{row.r3}</td>
                        <td className="py-3 px-4 font-mono tabular-nums">{row.r5}</td>
                        <td className="py-3 px-4 font-mono tabular-nums">{row.p5}</td>
                        <td className="py-3 px-4 font-mono text-[#245B45] font-bold tabular-nums">{row.mrr}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: WEIGHT TUNING */}
        {activeTab === "tuning" && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-[#FAF8F4] rounded-2xl border border-[#DDD7CB] p-6 space-y-4 shadow-xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className="p-2 rounded-xl bg-[#ECE8DE] border border-[#DDD7CB] text-[#3F4742]">
                      <Sliders className="w-4 h-4" />
                    </span>
                    <div>
                      <h3 className="font-headline text-[18px] font-semibold text-[#1E2420]">
                        Proposal Starting Weights
                      </h3>
                      <p className="text-[12px] text-[#3F4742]">
                        Initial untuned weights before evaluation
                      </p>
                    </div>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#ECE8DE] text-[#3F4742] border border-[#DDD7CB]">
                    Baseline
                  </span>
                </div>

                <div className="space-y-3 pt-2">
                  {[
                    { label: "Visual Similarity (w₁)", val: "0.40 (40%)", pct: 40, color: "bg-[#545D57]" },
                    { label: "Textual Similarity (w₂)", val: "0.25 (25%)", pct: 25, color: "bg-[#245B45]" },
                    { label: "Location Distance (w₃)", val: "0.15 (15%)", pct: 15, color: "bg-[#B89B63]" },
                    { label: "Time Difference (w₄)", val: "0.10 (10%)", pct: 10, color: "bg-[#A8B9A9]" },
                    { label: "Category & Brand (w₅)", val: "0.10 (10%)", pct: 10, color: "bg-[#3F4742]" },
                  ].map((w, idx) => (
                    <div key={idx} className="space-y-1">
                      <div className="flex items-center justify-between text-[12px]">
                        <span className="text-[#3F4742]">{w.label}</span>
                        <span className="font-mono font-semibold text-[#1E2420] tabular-nums">{w.val}</span>
                      </div>
                      <div className="w-full bg-[#DDD7CB] h-1.5 rounded-full overflow-hidden">
                        <div className={`h-full rounded-full ${w.color}`} style={{ width: `${w.pct}%` }} />
                      </div>
                    </div>
                  ))}
                </div>

                <p className="text-[12px] text-[#3F4742] leading-relaxed pt-3 border-t border-[#DDD7CB]">
                  Too much weight on raw photo similarity (40%) hurts ranking when lighting or angles differ between lost and found shots.
                </p>
              </div>

              <div className="bg-[#FAF8F4] rounded-2xl border-2 border-[#245B45] p-6 space-y-4 shadow-xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className="p-2 rounded-xl bg-[#E2F0E4] text-[#245B45]">
                      <Sparkles className="w-4 h-4" />
                    </span>
                    <div>
                      <h3 className="font-headline text-[18px] font-semibold text-[#1E2420]">
                        Production Weights
                      </h3>
                      <p className="text-[12px] text-[#245B45]">
                        3-factor check ({(threeFactorWeights.visual * 100).toFixed(0)}/
                        {(threeFactorWeights.textual * 100).toFixed(0)}/
                        {(threeFactorWeights.attribute * 100).toFixed(0)}) matched defaults
                      </p>
                    </div>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#E2F0E4] text-[#0B2B1D]">
                    Active
                  </span>
                </div>

                <div className="space-y-3 pt-2">
                  {[
                    { label: "Visual Similarity (w₁)", val: `${activeWeights.visual.toFixed(2)} (${(activeWeights.visual * 100).toFixed(0)}%)`, pct: activeWeights.visual * 100, color: "bg-[#245B45]" },
                    { label: "Textual Similarity (w₂)", val: `${activeWeights.textual.toFixed(2)} (${(activeWeights.textual * 100).toFixed(0)}%)`, pct: activeWeights.textual * 100, color: "bg-[#245B45]" },
                    { label: "Location Distance (w₃)", val: `${activeWeights.location.toFixed(2)} (${(activeWeights.location * 100).toFixed(0)}%)`, pct: activeWeights.location * 100, color: "bg-[#B89B63]" },
                    { label: "Time Difference (w₄)", val: `${activeWeights.time.toFixed(2)} (${(activeWeights.time * 100).toFixed(0)}%)`, pct: activeWeights.time * 100, color: "bg-[#A8B9A9]" },
                    { label: "Category & Brand (w₅)", val: `${activeWeights.attribute.toFixed(2)} (${(activeWeights.attribute * 100).toFixed(0)}%)`, pct: activeWeights.attribute * 100, color: "bg-[#245B45]" },
                  ].map((w, idx) => (
                    <div key={idx} className="space-y-1">
                      <div className="flex items-center justify-between text-[12px]">
                        <span className="text-[#3F4742]">{w.label}</span>
                        <span className="font-mono font-semibold text-[#245B45] tabular-nums">{w.val}</span>
                      </div>
                      <div className="w-full bg-[#DDD7CB] h-1.5 rounded-full overflow-hidden">
                        <div className={`h-full rounded-full ${w.color}`} style={{ width: `${w.pct}%` }} />
                      </div>
                    </div>
                  ))}
                </div>

                <p className="text-[12px] text-[#3F4742] leading-relaxed pt-3 border-t border-[#DDD7CB]">
                  <strong className="text-[#1E2420]">Validation Note:</strong> Because Open Images lacks GPS and timestamps, grid search tuned visual, text, and attributes (0.30/0.40/0.30) with identical MRR. Production keeps balanced 0.20/0.30/0.15/0.15/0.20 weights from <code className="text-[#245B45] font-mono">config.py</code>.
                </p>
              </div>
            </div>

            <div className="bg-[#FAF8F4] rounded-2xl border border-[#DDD7CB] p-6 sm:p-8 space-y-6 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="font-headline text-[22px] font-semibold text-[#1E2420]">
                    Weight Playground
                  </h3>
                  <p className="text-[13px] text-[#3F4742]">
                    Move the sliders to see how normalized weights change the score for Pair #1.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setSimWeights({ visual: 0.20, textual: 0.30, location: 0.15, time: 0.15, attribute: 0.20 })
                  }
                  className="px-3.5 py-2 rounded-lg bg-[#F3F0EA] hover:bg-[#ECE8DE] border border-[#DDD7CB] text-[12px] font-medium text-[#245B45] transition self-start cursor-pointer"
                >
                  Reset to Production Weights
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-5 gap-4">
                {[
                  { key: "visual", label: "Visual (w₁)", min: 0.05, max: 0.60, step: 0.05 },
                  { key: "textual", label: "Textual (w₂)", min: 0.05, max: 0.60, step: 0.05 },
                  { key: "location", label: "Location (w₃)", min: 0.05, max: 0.40, step: 0.05 },
                  { key: "time", label: "Time (w₄)", min: 0.05, max: 0.30, step: 0.05 },
                  { key: "attribute", label: "Attributes (w₅)", min: 0.05, max: 0.50, step: 0.05 },
                ].map((item) => (
                  <div
                    key={item.key}
                    className="p-4 rounded-xl bg-[#F3F0EA] border border-[#DDD7CB] space-y-2"
                  >
                    <div className="flex items-center justify-between text-[12px]">
                      <span className="font-semibold text-[#1E2420]">{item.label}</span>
                      <span className="font-mono text-[#245B45] font-bold tabular-nums">
                        {simWeights[item.key as keyof typeof simWeights].toFixed(2)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={item.min}
                      max={item.max}
                      step={item.step}
                      value={simWeights[item.key as keyof typeof simWeights]}
                      onChange={(e) =>
                        setSimWeights((prev) => ({
                          ...prev,
                          [item.key]: parseFloat(e.target.value),
                        }))
                      }
                      className="w-full accent-[#245B45] cursor-pointer"
                    />
                    <div className="text-[11px] text-[#3F4742] flex items-center justify-between">
                      <span>Normalized:</span>
                      <span className="font-mono font-semibold text-[#1E2420] tabular-nums">
                        {((simWeights[item.key as keyof typeof simWeights] / simWeightSum) * 100).toFixed(1)}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="p-4 rounded-xl bg-[#E2F0E4]/45 border border-[#245B45]/25 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <span className="text-[13px] font-semibold text-[#0B2B1D] flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#245B45]" />
                    Simulated Output on Pair #1 (Apple MacBook Pro):
                  </span>
                  <p className="text-[12px] text-[#3F4742]">
                    Sub-scores: Visual (91.2%), Textual (88.5%), Location (100%), Time (98.5%), Attributes (100%).
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-[12px] text-[#3F4742]">Calculated Match Score:</div>
                  <div className="font-headline text-[28px] font-semibold text-[#245B45] tabular-nums">
                    {simSampleScore}%
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: THRESHOLD & CONFUSION MATRIX */}
        {activeTab === "threshold" && (
          <div className="space-y-8">
            <div className="bg-[#FAF8F4] rounded-2xl border border-[#DDD7CB] p-6 sm:p-8 space-y-6 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="font-headline text-[22px] font-semibold text-[#1E2420]">
                    Score Cutoffs &amp; False Alert Tradeoff
                  </h3>
                  <p className="text-[13px] text-[#3F4742]">
                    Tested across 100 real-photo pairs (10 matches, 90 non-matches) from 45% to 70%.
                  </p>
                </div>
                <span className="px-3 py-1 rounded-full text-[12px] font-medium bg-[#E2F0E4] text-[#0B2B1D] self-start sm:self-auto">
                  Alert Cutoff: 70%
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-[13px] border-collapse">
                  <thead>
                    <tr className="border-b border-[#DDD7CB] text-[#3F4742] uppercase tracking-wider text-[11px]">
                      <th className="py-3 px-3">Threshold (&tau;)</th>
                      <th className="py-3 px-3">Precision</th>
                      <th className="py-3 px-3">Recall</th>
                      <th className="py-3 px-3">F1-Score</th>
                      <th className="py-3 px-3">TP</th>
                      <th className="py-3 px-3">FP</th>
                      <th className="py-3 px-3">TN</th>
                      <th className="py-3 px-3">FN</th>
                      <th className="py-3 px-3">Action Trigger</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DDD7CB] text-[#1E2420]">
                    {thresholdRows.map((row, idx) => {
                      const tagMap: Record<string, string> = {
                        "0.45": "Permissive Search",
                        "0.50": "Broad Feed",
                        "0.55": "Explore Candidate",
                        "0.60": "Baseline Cutoff",
                        "0.65": "Suggested Match",
                        "0.70": "Automatic In-App Alert",
                      };
                      const tauStr = row.threshold.toFixed(2);
                      const isHighlight = row.threshold >= 0.65;
                      return (
                        <tr key={idx} className={row.threshold === 0.7 ? "bg-[#E2F0E4]/45 font-semibold" : ""}>
                          <td className="py-3.5 px-3 font-mono tabular-nums">{tauStr}</td>
                          <td className="py-3.5 px-3 font-mono text-[#245B45] tabular-nums">
                            {(row.precision * 100).toFixed(1)}%
                          </td>
                          <td className="py-3.5 px-3 font-mono tabular-nums">
                            {(row.recall * 100).toFixed(1)}%
                          </td>
                          <td className="py-3.5 px-3 font-mono text-[#245B45] tabular-nums">
                            {row.f1_score.toFixed(3)}
                          </td>
                          <td className="py-3.5 px-3 font-mono tabular-nums">{row.tp}</td>
                          <td className="py-3.5 px-3 font-mono text-[#BA1A1A] tabular-nums">{row.fp}</td>
                          <td className="py-3.5 px-3 font-mono text-[#245B45] tabular-nums">{row.tn}</td>
                          <td className="py-3.5 px-3 font-mono tabular-nums">{row.fn}</td>
                          <td className="py-3.5 px-3">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium ${
                                isHighlight
                                  ? "bg-[#245B45] text-[#F5F2EB]"
                                  : "bg-[#ECE8DE] text-[#3F4742] border border-[#DDD7CB]"
                              }`}
                            >
                              {tagMap[tauStr] || "Candidate Review"}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="p-4 rounded-xl bg-[#F3F0EA] border border-[#DDD7CB] text-[13px] text-[#3F4742] space-y-1.5">
                <span className="font-semibold text-[#1E2420] flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-[#245B45]" />
                  Why FindIt Uses &ge; 70% for Automatic Match Notifications:
                </span>
                <p className="leading-relaxed">
                  At &tau; = 0.70, Precision reaches{" "}
                  <strong className="text-[#1E2420]">
                    {((thresholdRows.find((r) => r.threshold === 0.7)?.precision ?? 0.9091) * 100).toFixed(1)}%
                  </strong>{" "}
                  and F1-score reaches{" "}
                  <strong className="text-[#1E2420]">
                    {(thresholdRows.find((r) => r.threshold === 0.7)?.f1_score ?? 0.9524).toFixed(3)}
                  </strong>{" "}
                  with zero false negatives (FN = 0), cutting false positives from 81 (at &tau; = 0.45) down to just 1 while dispatching genuine matches immediately.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: BENCHMARK DATASET EXPLORER */}
        {activeTab === "dataset" && (
          <div className="space-y-6">
            <div className="p-4 rounded-2xl bg-[#FAF8F4] border border-[#DDD7CB] flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="flex flex-wrap items-center gap-1 bg-[#ECE8DE] p-1 rounded-lg border border-[#DDD7CB]">
                  {[
                    { id: "all", label: "All Benchmark Pairs" },
                    { id: "match", label: "Ground Truth Matches" },
                    { id: "distractor", label: "Negative Distractors" },
                  ].map((btn) => (
                    <button
                      key={btn.id}
                      type="button"
                      onClick={() => setFilterType(btn.id as typeof filterType)}
                      className={`px-3 py-1.5 rounded-md text-[12px] font-medium transition cursor-pointer shrink-0 whitespace-nowrap ${
                        filterType === btn.id
                          ? "bg-[#245B45] text-[#F5F2EB]"
                          : "text-[#3F4742] hover:text-[#1E2420]"
                      }`}
                    >
                      {btn.label}
                    </button>
                  ))}
                </div>

                <select
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-[#F3F0EA] border border-[#DDD7CB] text-[12px] text-[#1E2420] focus:outline-none focus:border-[#245B45] cursor-pointer"
                >
                  <option value="all">All Categories ({SAMPLE_BENCHMARK_PAIRS.length} Pairs)</option>
                  <option value="electronics">Electronics</option>
                  <option value="id_cards">NID &amp; ID Cards</option>
                  <option value="bags_wallets">Wallets &amp; Bags</option>
                  <option value="books_notes">Books &amp; Notes</option>
                  <option value="keys">Keys</option>
                </select>
              </div>

              <div className="relative w-full lg:w-64 shrink-0">
                <Search className="w-4 h-4 text-[#3F4742] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  placeholder="Search benchmark title, brand..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 rounded-lg bg-[#F3F0EA] border border-[#DDD7CB] text-[12px] text-[#1E2420] placeholder:text-[#545D57] focus:outline-none focus:border-[#245B45]"
                />
              </div>
            </div>

            <div className="space-y-4">
              {filteredPairs.map((pair) => (
                <div
                  key={pair.pairId}
                  className="editorial-card p-5 rounded-2xl space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DDD7CB] pb-3">
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-[12px] text-[#3F4742] font-semibold">
                        Pair #{pair.pairId}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium uppercase ${
                          pair.isGroundTruthMatch
                            ? "bg-[#E2F0E4] text-[#0B2B1D]"
                            : "bg-[#FCE2DF] text-[#520808]"
                        }`}
                      >
                        {pair.isGroundTruthMatch ? "Match" : "Non-Match"}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium uppercase bg-[#ECE8DE] text-[#3F4742] border border-[#DDD7CB]">
                        {pair.category.replace("_", " ")}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-[12px] text-[#3F4742]">Match Score:</span>
                      <span
                        className={`text-[16px] font-bold font-mono tabular-nums ${
                          pair.scores.combined >= 80 ? "text-[#245B45]" : "text-[#996B1D]"
                        }`}
                      >
                        {pair.scores.combined}%
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-[13px]">
                    <div className="p-4 rounded-xl bg-[#F3F0EA] border border-[#DDD7CB] space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#996B1D]">
                          Lost Report
                        </span>
                        <span className="text-[11px] text-[#545D57] flex items-center gap-1 tabular-nums">
                          <Clock className="w-3 h-3" />
                          {pair.lost.dateTime.slice(11, 16)}
                        </span>
                      </div>
                      <h4 className="font-headline text-[16px] font-semibold text-[#1E2420]">
                        {pair.lost.title}
                      </h4>
                      <p className="text-[#3F4742] leading-relaxed text-[12px]">{pair.lost.desc}</p>
                      <div className="flex items-center gap-1.5 text-[11px] text-[#3F4742] pt-1">
                        <MapPin className="w-3 h-3 text-[#245B45]" />
                        <span>{pair.lost.zone}</span>
                      </div>
                    </div>

                    <div className="p-4 rounded-xl bg-[#F3F0EA] border border-[#DDD7CB] space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#245B45]">
                          Found Report
                        </span>
                        <span className="text-[11px] text-[#545D57] flex items-center gap-1 tabular-nums">
                          <Clock className="w-3 h-3" />
                          {pair.found.dateTime.slice(11, 16)}
                        </span>
                      </div>
                      <h4 className="font-headline text-[16px] font-semibold text-[#1E2420]">
                        {pair.found.title}
                      </h4>
                      <p className="text-[#3F4742] leading-relaxed text-[12px]">{pair.found.desc}</p>
                      <div className="flex items-center gap-1.5 text-[11px] text-[#3F4742] pt-1">
                        <MapPin className="w-3 h-3 text-[#245B45]" />
                        <span>{pair.found.zone}</span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-1">
                    {[
                      { label: "Photo", val: pair.scores.visual },
                      { label: "Description", val: pair.scores.textual },
                      { label: "Location", val: pair.scores.location },
                      { label: "Time", val: pair.scores.time },
                      { label: "Details", val: pair.scores.attribute },
                    ].map((s, idx) => (
                      <div
                        key={idx}
                        className="p-2 rounded-lg bg-[#F3F0EA] border border-[#DDD7CB] text-center"
                      >
                        <div className="text-[11px] text-[#3F4742] truncate">{s.label}</div>
                        <div className="font-mono font-semibold text-[12px] text-[#1E2420] tabular-nums">
                          {s.val !== null ? (
                            `${s.val}%`
                          ) : (
                            <span className="text-[#996B1D]">Text-only</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="pt-2 border-t border-[#DDD7CB] flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="text-[#3F4742] font-semibold">Matched Clues:</span>
                    {pair.cues.map((c, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-0.5 rounded-full bg-[#F3F0EA] border border-[#DDD7CB] text-[#1E2420]"
                      >
                        {c}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 5: EFFICIENCY GUARDS */}
        {activeTab === "guards" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-6 rounded-2xl bg-[#FAF8F4] border border-[#DDD7CB] space-y-3 shadow-xs">
                <div className="w-10 h-10 rounded-xl bg-[#E2F0E4] flex items-center justify-center text-[#245B45]">
                  <Database className="w-5 h-5" />
                </div>
                <h3 className="font-headline text-[18px] font-semibold text-[#1E2420]">
                  Saved Image &amp; Text Vectors
                </h3>
                <p className="text-[13px] text-[#3F4742] leading-relaxed">
                  OpenCLIP (512-dim) and S-BERT (384-dim) vectors are generated once on upload and saved in MongoDB (<code className="text-[#245B45] font-mono">imageEmbedding</code>, <code className="text-[#245B45] font-mono">textEmbedding</code>). Searches compare stored vectors instead of re-running models every time.
                </p>
                <div className="pt-2 border-t border-[#DDD7CB] text-[12px] text-[#245B45] font-medium">
                  Avoids repeated PyTorch inference
                </div>
              </div>

              <div className="p-6 rounded-2xl bg-[#FAF8F4] border border-[#DDD7CB] space-y-3 shadow-xs">
                <div className="w-10 h-10 rounded-xl bg-[#E2F0E4] flex items-center justify-center text-[#245B45]">
                  <Cpu className="w-5 h-5" />
                </div>
                <h3 className="font-headline text-[18px] font-semibold text-[#1E2420]">
                  Matches Without Photos
                </h3>
                <p className="text-[13px] text-[#3F4742] leading-relaxed">
                  When a report has no photo, the missing visual weight (0.20) is dropped and the remaining text, location, time, and attribute weights scale automatically to sum to 1.00.
                </p>
                <div className="pt-2 border-t border-[#DDD7CB] text-[12px] text-[#245B45] font-medium">
                  Supports text-only reports cleanly
                </div>
              </div>

              <div className="p-6 rounded-2xl bg-[#FAF8F4] border border-[#DDD7CB] space-y-3 shadow-xs">
                <div className="w-10 h-10 rounded-xl bg-[#E2F0E4] flex items-center justify-center text-[#245B45]">
                  <Layers className="w-5 h-5" />
                </div>
                <h3 className="font-headline text-[18px] font-semibold text-[#1E2420]">
                  Batch Processing &amp; Timeouts
                </h3>
                <p className="text-[13px] text-[#3F4742] leading-relaxed">
                  FastAPI exposes <code className="text-[#245B45] font-mono">/api/batch-embed</code> for up to 50 items per request. If the AI service times out, Express falls back to attribute and text scoring so uploads still save.
                </p>
                <div className="pt-2 border-t border-[#DDD7CB] text-[12px] text-[#245B45] font-medium">
                  Safe fallback when AI worker is busy
                </div>
              </div>
            </div>

            <div className="p-6 sm:p-8 rounded-2xl bg-[#FAF8F4] border border-[#DDD7CB] space-y-4 shadow-xs">
              <h3 className="font-headline text-[20px] font-semibold text-[#1E2420]">
                How Reports Move Through FindIt
              </h3>
              <p className="text-[13px] text-[#3F4742] leading-relaxed">
                Submitted items travel from the Next.js upload form &rarr; Express REST API (<code className="text-[#245B45] font-mono">/api/items</code>) &rarr; FastAPI OpenCLIP + S-BERT service &rarr; MongoDB vector storage.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-2 text-[12px] font-mono">
                <div className="p-3.5 bg-[#F3F0EA] rounded-xl border border-[#DDD7CB] text-center space-y-1">
                  <div className="text-[10px] text-[#3F4742] uppercase">Step 1: Frontend</div>
                  <div className="font-bold text-[#1E2420]">Next.js Upload UI</div>
                  <div className="text-[11px] text-[#245B45]">Multipart FormData</div>
                </div>

                <div className="p-3.5 bg-[#F3F0EA] rounded-xl border border-[#DDD7CB] text-center space-y-1">
                  <div className="text-[10px] text-[#3F4742] uppercase">Step 2: API Gateway</div>
                  <div className="font-bold text-[#1E2420]">Express.js Backend</div>
                  <div className="text-[11px] text-[#245B45]">Multer + Cloudinary</div>
                </div>

                <div className="p-3.5 bg-[#F3F0EA] rounded-xl border border-[#DDD7CB] text-center space-y-1">
                  <div className="text-[10px] text-[#3F4742] uppercase">Step 3: AI Engine</div>
                  <div className="font-bold text-[#1E2420]">FastAPI PyTorch</div>
                  <div className="text-[11px] text-[#245B45]">CLIP &amp; S-BERT Vectors</div>
                </div>

                <div className="p-3.5 bg-[#F3F0EA] rounded-xl border border-[#DDD7CB] text-center space-y-1">
                  <div className="text-[10px] text-[#3F4742] uppercase">Step 4: Persistence</div>
                  <div className="font-bold text-[#1E2420]">MongoDB Cluster</div>
                  <div className="text-[11px] text-[#245B45]">Dense Vector Cache</div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
