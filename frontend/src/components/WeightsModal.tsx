"use client";

import React, { useState, useEffect } from "react";
import {
  X,
  Image as ImageIcon,
  FileText,
  MapPin,
  Clock,
  Tag,
  ShieldAlert,
  Sliders,
  Sparkles,
  RotateCcw,
  CheckCircle2,
  Database,
  Cpu,
  RefreshCw,
} from "lucide-react";
import {
  getAIWeights,
  tuneAIWeights,
  resetAIWeights,
  getAICacheTelemetry,
} from "../services/api";

interface WeightsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function WeightsModal({ isOpen, onClose }: WeightsModalProps) {
  const [activeTab, setActiveTab] = useState<"tune" | "specs">("tune");

  // Dynamic Weights State (percentages 0-100, matches ai-service defaults)
  const [visualWeight, setVisualWeight] = useState(20);
  const [textualWeight, setTextualWeight] = useState(30);
  const [locationWeight, setLocationWeight] = useState(15);
  const [timeWeight, setTimeWeight] = useState(15);
  const [attributeWeight, setAttributeWeight] = useState(20);

  const [isLoading, setIsLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ text: string; type: "success" | "error" } | null>(null);

  // Telemetry state
  const [telemetry, setTelemetry] = useState<{
    aiServiceCache?: {
      imageCacheEntries?: number | string;
      textCacheEntries?: number | string;
    };
    [key: string]: unknown;
  } | null>(null);

  const refreshTelemetry = () => {
    getAICacheTelemetry().then((data) => setTelemetry(data)).catch(() => {});
  };

  useEffect(() => {
    let ignore = false;
    if (isOpen) {
      getAIWeights()
        .then((data) => {
          if (!ignore && data?.currentWeights) {
            setVisualWeight(Math.round((data.currentWeights.visual ?? 0.4) * 100));
            setTextualWeight(Math.round((data.currentWeights.textual ?? 0.25) * 100));
            setLocationWeight(Math.round((data.currentWeights.location ?? 0.15) * 100));
            setTimeWeight(Math.round((data.currentWeights.time ?? 0.1) * 100));
            setAttributeWeight(Math.round((data.currentWeights.attribute ?? 0.1) * 100));
          }
        })
        .catch(() => {});

      getAICacheTelemetry()
        .then((data) => {
          if (!ignore) {
            setTelemetry(data);
          }
        })
        .catch(() => {});
    }
    return () => {
      ignore = true;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const totalSum = visualWeight + textualWeight + locationWeight + timeWeight + attributeWeight;
  const isNormalized = totalSum === 100;

  const handleApplyTuning = async () => {
    if (!isNormalized) {
      setStatusMessage({ text: `Total weights sum must equal 100% (currently ${totalSum}%).`, type: "error" });
      return;
    }

    setIsLoading(true);
    setStatusMessage(null);
    try {
      await tuneAIWeights({
        visual: visualWeight / 100,
        textual: textualWeight / 100,
        location: locationWeight / 100,
        time: timeWeight / 100,
        attribute: attributeWeight / 100,
      });
      setStatusMessage({ text: "Matching weights updated.", type: "success" });
      refreshTelemetry();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to update weights.";
      setStatusMessage({ text: msg, type: "error" });
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetBaseline = async () => {
    setIsLoading(true);
    setStatusMessage(null);
    try {
      await resetAIWeights();
      setVisualWeight(20);
      setTextualWeight(30);
      setLocationWeight(15);
      setTimeWeight(15);
      setAttributeWeight(20);
      setStatusMessage({ text: "Weights restored to default (20 / 30 / 15 / 15 / 20).", type: "success" });
      refreshTelemetry();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to reset weights.";
      setStatusMessage({ text: msg, type: "error" });
    } finally {
      setIsLoading(false);
    }
  };

  const weightsSpec = [
    {
      factor: "Visual Similarity (W_img)",
      weight: "0.20 (20%)",
      icon: ImageIcon,
      model: "Photo Feature Matching (OpenCLIP ViT-B/32)",
      description:
        "Cosine similarity between normalized image embedding vectors. Evaluates shape, texture, color patterns, and visual appearance.",
      fallback: "When no image is provided, weights dynamically re-normalize to text and attributes.",
    },
    {
      factor: "Semantic Description (W_txt)",
      weight: "0.30 (30%)",
      icon: FileText,
      model: "Text Meaning Matching (all-MiniLM-L6-v2)",
      description:
        "Dense semantic vector similarity across titles, descriptions, and distinctive notes. Captures synonyms (e.g. 'rucksack' ≈ 'backpack').",
      fallback: "Text-only fallback when photos are missing.",
    },
    {
      factor: "Location Proximity (W_loc)",
      weight: "0.15 (15%)",
      icon: MapPin,
      model: "Sylhet Area & Landmark Proximity",
      description:
        "Checks how close the lost and found locations are across Sylhet neighborhoods.",
      fallback: "Area-level match score.",
    },
    {
      factor: "Time Proximity (W_time)",
      weight: "0.15 (15%)",
      icon: Clock,
      model: "Exponential Time-Decay Function",
      description:
        "Calculates time interval: |t_found - t_lost|. Items found shortly after being lost score near 1.0; score gradually decays over days.",
      fallback: "Timestamp delta penalty.",
    },
    {
      factor: "Attributes & Brand (W_attr)",
      weight: "0.20 (20%)",
      icon: Tag,
      model: "Exact / Fuzzy Categorical Overlap",
      description:
        "Calculated from category match, brand equality, and primary/secondary color overlap.",
      fallback: "Categorical intersection.",
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1E2420]/45 backdrop-blur-sm modal-backdrop-in">
      <div className="relative w-full max-w-2xl bg-[#FAF8F4] rounded-2xl shadow-[0_24px_48px_-12px_rgba(32,39,34,0.18)] border border-[#DDD7CB] overflow-hidden flex flex-col max-h-[92vh] text-[#1E2420] modal-panel-in">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#DDD7CB] bg-[#F3F0EA]">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-[#E2F0E4] text-[#245B45] border border-[#245B45]/15 rounded-xl">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-headline text-xl font-bold text-[#1E2420]">
                How Matching Works
              </h3>
              <p className="text-xs text-[#3F4742]">
                Adjust how photo, text, location, time, and details affect match scores
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close matching weights modal"
            className="p-1.5 rounded-full text-[#3F4742] hover:text-[#1E2420] hover:bg-[#DDD7CB]/60 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Selector */}
        <div className="flex border-b border-[#DDD7CB] bg-[#FAF8F4] px-6 pt-2">
          <button
            onClick={() => setActiveTab("tune")}
            className={`pb-2.5 px-3 text-xs font-semibold transition border-b-2 cursor-pointer flex items-center gap-2 ${
              activeTab === "tune"
                ? "border-[#245B45] text-[#245B45]"
                : "border-transparent text-[#3F4742] hover:text-[#1E2420]"
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Interactive Weight Tuning (Live)</span>
          </button>
          <button
            onClick={() => setActiveTab("specs")}
            className={`pb-2.5 px-3 text-xs font-semibold transition border-b-2 cursor-pointer flex items-center gap-2 ${
              activeTab === "specs"
                ? "border-[#245B45] text-[#245B45]"
                : "border-transparent text-[#3F4742] hover:text-[#1E2420]"
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Formulation &amp; Explainability Specs</span>
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-5 overflow-y-auto space-y-5 bg-[#FAF8F4]">
          {statusMessage && (
            <div
              className={`p-3 rounded-xl border text-xs font-medium flex items-center gap-2 animate-fadeIn ${
                statusMessage.type === "success"
                  ? "bg-[#E2F0E4] border-[#245B45]/20 text-[#0B2B1D]"
                  : "bg-[#FCE2DF] border-[#BA1A1A]/20 text-[#520808]"
              }`}
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{statusMessage.text}</span>
            </div>
          )}

          {activeTab === "tune" ? (
            <div className="space-y-4">
              {/* Formula & Sum Badge */}
              <div className="p-4 rounded-xl bg-[#F3F0EA] border border-[#DDD7CB] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#245B45] block">
                    Active Formula
                  </span>
                  <code className="text-xs sm:text-sm font-mono text-[#1E2420] mt-0.5 block">
                    {(visualWeight / 100).toFixed(2)}(S_img) + {(textualWeight / 100).toFixed(2)}(S_txt) + {(locationWeight / 100).toFixed(2)}(S_loc) + {(timeWeight / 100).toFixed(2)}(S_time) + {(attributeWeight / 100).toFixed(2)}(S_attr)
                  </code>
                </div>
                <div
                  className={`px-3 py-1.5 rounded-full border font-mono text-xs font-bold self-start sm:self-auto whitespace-nowrap ${
                    isNormalized
                      ? "bg-[#E2F0E4] text-[#0B2B1D] border-[#245B45]/25"
                      : "bg-[#F9EBD2] text-[#3B2804] border-[#B89B63]/40"
                  }`}
                >
                  Sum: {totalSum}% {isNormalized ? "✓ Valid" : "⚠ Must be 100%"}
                </div>
              </div>

              {/* Sliders */}
              <div className="space-y-3.5 p-4 rounded-xl bg-[#F3F0EA] border border-[#DDD7CB]">
                {/* Visual */}
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-[#1E2420] font-semibold flex items-center gap-1.5">
                      <ImageIcon className="w-3.5 h-3.5 text-[#245B45]" /> Visual Weight (OpenCLIP)
                    </span>
                    <span className="font-mono text-[#245B45] font-bold tabular-nums">{visualWeight}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="80"
                    step="5"
                    value={visualWeight}
                    onChange={(e) => setVisualWeight(Number(e.target.value))}
                    className="w-full accent-[#245B45] h-1.5 bg-[#DDD7CB] rounded-lg cursor-pointer"
                  />
                </div>

                {/* Textual */}
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-[#1E2420] font-semibold flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-[#245B45]" /> Semantic Text Weight (S-BERT)
                    </span>
                    <span className="font-mono text-[#245B45] font-bold tabular-nums">{textualWeight}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="80"
                    step="5"
                    value={textualWeight}
                    onChange={(e) => setTextualWeight(Number(e.target.value))}
                    className="w-full accent-[#245B45] h-1.5 bg-[#DDD7CB] rounded-lg cursor-pointer"
                  />
                </div>

                {/* Location */}
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-[#1E2420] font-semibold flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#245B45]" /> Location Proximity Weight
                    </span>
                    <span className="font-mono text-[#245B45] font-bold tabular-nums">{locationWeight}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="50"
                    step="5"
                    value={locationWeight}
                    onChange={(e) => setLocationWeight(Number(e.target.value))}
                    className="w-full accent-[#245B45] h-1.5 bg-[#DDD7CB] rounded-lg cursor-pointer"
                  />
                </div>

                {/* Time */}
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-[#1E2420] font-semibold flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#245B45]" /> Time Decay Weight
                    </span>
                    <span className="font-mono text-[#245B45] font-bold tabular-nums">{timeWeight}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="40"
                    step="5"
                    value={timeWeight}
                    onChange={(e) => setTimeWeight(Number(e.target.value))}
                    className="w-full accent-[#245B45] h-1.5 bg-[#DDD7CB] rounded-lg cursor-pointer"
                  />
                </div>

                {/* Attributes */}
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-[#1E2420] font-semibold flex items-center gap-1.5">
                      <Tag className="w-3.5 h-3.5 text-[#245B45]" /> Categorical Attributes &amp; Color
                    </span>
                    <span className="font-mono text-[#245B45] font-bold tabular-nums">{attributeWeight}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="40"
                    step="5"
                    value={attributeWeight}
                    onChange={(e) => setAttributeWeight(Number(e.target.value))}
                    className="w-full accent-[#245B45] h-1.5 bg-[#DDD7CB] rounded-lg cursor-pointer"
                  />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleResetBaseline}
                  disabled={isLoading}
                  className="px-3.5 py-2 text-xs font-semibold text-[#3F4742] hover:text-[#1E2420] bg-[#FAF8F4] hover:bg-[#ECE8DE] border border-[#DDD7CB] rounded-full transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset to Baseline</span>
                </button>

                <button
                  type="button"
                  onClick={handleApplyTuning}
                  disabled={isLoading || !isNormalized}
                  className="px-5 py-2 text-xs font-semibold text-[#F5F2EB] bg-[#245B45] hover:bg-[#1C4736] rounded-full transition flex items-center gap-1.5 cursor-pointer disabled:opacity-40 shadow-sm"
                >
                  {isLoading ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  <span>Apply &amp; Tune Weights</span>
                </button>
              </div>

              {/* Cache & Architecture Telemetry Box */}
              {telemetry && (
                <div className="p-3.5 rounded-xl bg-[#F3F0EA] border border-[#DDD7CB] text-xs text-[#3F4742] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#1E2420] flex items-center gap-1.5">
                      <Cpu className="w-3.5 h-3.5 text-[#245B45]" />
                      Live Cache &amp; Resilience Telemetry:
                    </span>
                    <span className="text-[10px] font-semibold text-[#0B2B1D] bg-[#E2F0E4] px-2.5 py-0.5 rounded-full border border-[#245B45]/20">
                      Active
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px] font-mono">
                    <div className="p-2.5 rounded-lg bg-[#FAF8F4] border border-[#DDD7CB]">
                      <span className="block text-[#3F4742]">Backend Match TTL</span>
                      <span className="text-[#1E2420] font-bold">30s In-Memory</span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-[#FAF8F4] border border-[#DDD7CB]">
                      <span className="block text-[#3F4742]">Image Vector Cache</span>
                      <span className="text-[#1E2420] font-bold">
                        {telemetry.aiServiceCache?.imageCacheEntries ?? "Active (LRU)"}
                      </span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-[#FAF8F4] border border-[#DDD7CB]">
                      <span className="block text-[#3F4742]">Text Vector Cache</span>
                      <span className="text-[#1E2420] font-bold">
                        {telemetry.aiServiceCache?.textCacheEntries ?? "Active (LRU)"}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {/* Formula Display */}
              <div className="p-4 rounded-xl bg-[#F3F0EA] border border-[#DDD7CB]">
                <span className="text-[11px] font-semibold tracking-wider uppercase text-[#245B45] block mb-1">
                  Default Scoring Formula
                </span>
                <code className="text-sm font-mono block text-[#245B45] font-semibold">
                  Score = 0.20(Photo) + 0.30(Text) + 0.15(Location) + 0.15(Time) + 0.20(Details)
                </code>
                <p className="text-xs text-[#3F4742] mt-2">
                  Used across FindIt to rank possible lost-and-found matches. If an item has no photo, its weight is redistributed to text and details.
                </p>
              </div>

              {/* Breakdown cards */}
              <div className="space-y-3">
                {weightsSpec.map((w, index) => {
                  const Icon = w.icon;
                  return (
                    <div
                      key={index}
                      className="p-3.5 rounded-xl border border-[#DDD7CB] bg-[#FAF8F4] flex flex-col sm:flex-row sm:items-start gap-3"
                    >
                      <div className="flex items-center gap-2 sm:gap-3 min-w-[200px]">
                        <div className="p-2 rounded-lg bg-[#E2F0E4] border border-[#245B45]/15 text-[#245B45]">
                          <Icon className="w-4 h-4" />
                        </div>
                        <div>
                          <h4 className="text-sm font-semibold text-[#1E2420]">{w.factor}</h4>
                          <span className="inline-block text-xs font-bold text-[#245B45]">
                            Default: {w.weight}
                          </span>
                        </div>
                      </div>
                      <div className="flex-1 text-xs text-[#3F4742]">
                        <p className="leading-relaxed">{w.description}</p>
                        <div className="mt-1 flex items-center gap-1.5 text-[11px] text-[#3F4742] font-mono">
                          <span className="font-semibold text-[#1E2420]">Model:</span> {w.model}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Ethics / Verification Notice */}
              <div className="p-3.5 rounded-xl bg-[#F9EBD2] border border-[#B89B63]/35 text-[#3B2804] flex items-start gap-2.5">
                <ShieldAlert className="w-5 h-5 text-[#9A7B3E] shrink-0 mt-0.5" />
                <div className="text-xs">
                  <span className="font-semibold text-[#1E2420]">Ownership Verification Safeguard:</span>
                  <p className="mt-0.5 leading-relaxed text-[#3F4742]">
                    The AI system ranks candidates and explains why they match. By design,{" "}
                    <strong className="text-[#1E2420]">the AI will NEVER automatically confirm ownership or release an item</strong>. Final release requires manual review by authorized verification administrators.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-[#DDD7CB] bg-[#F3F0EA] flex items-center justify-between">
          <span className="text-[11px] text-[#3F4742] flex items-center gap-1.5">
            <Database className="w-3.5 h-3.5 text-[#245B45]" />
            MongoDB Vector Persistent Cache &bull; Resilient Fallbacks
          </span>
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-[#1E2420] bg-[#FAF8F4] border border-[#DDD7CB] rounded-full hover:bg-[#ECE8DE] transition cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
