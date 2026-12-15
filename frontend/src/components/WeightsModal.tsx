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

  const [visualWeight, setVisualWeight] = useState(40);
  const [textualWeight, setTextualWeight] = useState(25);
  const [locationWeight, setLocationWeight] = useState(15);
  const [timeWeight, setTimeWeight] = useState(10);
  const [attributeWeight, setAttributeWeight] = useState(10);

  const [isLoading, setIsLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ text: string; type: "success" | "error" } | null>(null);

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
      setStatusMessage({ text: `Total weights must equal 100% (currently ${totalSum}%).`, type: "error" });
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
      setStatusMessage({ text: "Multimodal AI weights updated.", type: "success" });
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
      setVisualWeight(40);
      setTextualWeight(25);
      setLocationWeight(15);
      setTimeWeight(10);
      setAttributeWeight(10);
      setStatusMessage({ text: "Weights restored to default baseline (40/25/15/10/10).", type: "success" });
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
      weight: "0.40 (40%)",
      icon: ImageIcon,
      model: "OpenCLIP ViT-B/32",
      description:
        "Cosine similarity between normalized image embeddings evaluating shape, texture, and visual appearance.",
    },
    {
      factor: "Semantic Description (W_txt)",
      weight: "0.25 (25%)",
      icon: FileText,
      model: "all-MiniLM-L6-v2",
      description:
        "Dense vector similarity across titles, descriptions, and marks capturing synonymous phrasing.",
    },
    {
      factor: "Spatiotemporal Location (W_loc)",
      weight: "0.15 (15%)",
      icon: MapPin,
      model: "Sylhet Geographic Zone Proximity",
      description:
        "Geographic proximity between lost and found coordinates across Sylhet hubs.",
    },
    {
      factor: "Time Proximity (W_time)",
      weight: "0.10 (10%)",
      icon: Clock,
      model: "Exponential Time-Decay Function",
      description:
        "Scores reports found shortly after loss near 1.0, decaying gradually over time.",
    },
    {
      factor: "Attributes & Brand (W_attr)",
      weight: "0.10 (10%)",
      icon: Tag,
      model: "Exact / Fuzzy Categorical Overlap",
      description:
        "Compares item category, brand equality, and primary/secondary color overlap.",
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-2xl bg-[#161B18] rounded-2xl border border-[#252E27] overflow-hidden flex flex-col max-h-[92vh] text-[#F3F4EF]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#252E27] bg-[#121614]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#45B58A]/12 text-[#45B58A] border border-[#45B58A]/25 flex items-center justify-center shrink-0">
              <Sliders className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-display text-base font-semibold text-[#F3F4EF]">
                Matching Weights &amp; Formula
              </h3>
              <p className="text-xs text-[#9AA49C]">
                Live weight tuning and scoring specification
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#9AA49C] hover:text-[#F3F4EF] hover:bg-[#1C231E] transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-[#252E27] bg-[#121614] px-6">
          <button
            onClick={() => setActiveTab("tune")}
            className={`py-2.5 px-3 text-xs font-medium transition-colors border-b-2 cursor-pointer flex items-center gap-2 whitespace-nowrap ${
              activeTab === "tune"
                ? "border-[#45B58A] text-[#45B58A]"
                : "border-transparent text-[#9AA49C] hover:text-[#F3F4EF]"
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Interactive Tuning</span>
          </button>
          <button
            onClick={() => setActiveTab("specs")}
            className={`py-2.5 px-3 text-xs font-medium transition-colors border-b-2 cursor-pointer flex items-center gap-2 whitespace-nowrap ${
              activeTab === "specs"
                ? "border-[#45B58A] text-[#45B58A]"
                : "border-transparent text-[#9AA49C] hover:text-[#F3F4EF]"
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Formula &amp; Specs</span>
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-5 overflow-y-auto space-y-5">
          {statusMessage && (
            <div
              className={`p-3 rounded-lg border text-xs flex items-center gap-2 ${
                statusMessage.type === "success"
                  ? "bg-[#45B58A]/12 border-[#45B58A]/35 text-[#45B58A]"
                  : "bg-rose-950/50 border-rose-500/30 text-rose-300"
              }`}
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{statusMessage.text}</span>
            </div>
          )}

          {activeTab === "tune" ? (
            <div className="space-y-4">
              {/* Formula Bar */}
              <div className="p-4 rounded-xl bg-[#101311] border border-[#252E27] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <span className="text-[11px] font-medium text-[#45B58A] block">
                    Active Formula
                  </span>
                  <code className="text-xs font-mono text-[#F3F4EF] mt-0.5 block tabular-nums break-words">
                    {(visualWeight / 100).toFixed(2)}(S_img) + {(textualWeight / 100).toFixed(2)}(S_txt) + {(locationWeight / 100).toFixed(2)}(S_loc) + {(timeWeight / 100).toFixed(2)}(S_time) + {(attributeWeight / 100).toFixed(2)}(S_attr)
                  </code>
                </div>
                <div
                  className={`px-3 py-1 rounded-md border font-mono text-xs font-medium self-start sm:self-auto shrink-0 tabular-nums ${
                    isNormalized
                      ? "bg-[#45B58A]/12 text-[#45B58A] border-[#45B58A]/30"
                      : "bg-amber-500/12 text-amber-300 border-amber-500/30"
                  }`}
                >
                  Sum: {totalSum}% {isNormalized ? "· Valid" : "· Must equal 100%"}
                </div>
              </div>

              {/* Sliders */}
              <div className="space-y-4 p-4 rounded-xl bg-[#101311] border border-[#252E27]">
                {[
                  {
                    label: "Visual Weight (OpenCLIP)",
                    icon: ImageIcon,
                    value: visualWeight,
                    max: 80,
                    onChange: setVisualWeight,
                  },
                  {
                    label: "Semantic Text Weight (S-BERT)",
                    icon: FileText,
                    value: textualWeight,
                    max: 80,
                    onChange: setTextualWeight,
                  },
                  {
                    label: "Location Proximity Weight",
                    icon: MapPin,
                    value: locationWeight,
                    max: 50,
                    onChange: setLocationWeight,
                  },
                  {
                    label: "Time Decay Weight",
                    icon: Clock,
                    value: timeWeight,
                    max: 40,
                    onChange: setTimeWeight,
                  },
                  {
                    label: "Attributes & Color Weight",
                    icon: Tag,
                    value: attributeWeight,
                    max: 40,
                    onChange: setAttributeWeight,
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <div key={item.label}>
                      <div className="flex justify-between text-xs mb-1.5">
                        <span className="text-[#F3F4EF] font-medium flex items-center gap-1.5">
                          <Icon className="w-3.5 h-3.5 text-[#45B58A]" />
                          {item.label}
                        </span>
                        <span className="font-mono text-[#45B58A] font-semibold tabular-nums">
                          {item.value}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max={item.max}
                        step="5"
                        value={item.value}
                        onChange={(e) => item.onChange(Number(e.target.value))}
                        className="w-full accent-[#45B58A] h-1.5 bg-[#161B18] rounded-lg cursor-pointer"
                      />
                    </div>
                  );
                })}
              </div>

              {/* Actions */}
              <div className="flex items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleResetBaseline}
                  disabled={isLoading}
                  className="px-3.5 py-2 text-xs font-medium text-[#9AA49C] hover:text-[#F3F4EF] bg-[#101311] border border-[#252E27] hover:border-[#38473C] rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Baseline</span>
                </button>

                <button
                  type="button"
                  onClick={handleApplyTuning}
                  disabled={isLoading || !isNormalized}
                  className="px-4 py-2 text-xs font-semibold text-[#0D120F] bg-[#45B58A] hover:bg-[#3CA37C] rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-40 whitespace-nowrap"
                >
                  {isLoading ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  <span>Apply Weights</span>
                </button>
              </div>

              {telemetry && (
                <div className="p-4 rounded-xl bg-[#101311] border border-[#252E27] text-xs text-[#9AA49C] space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-[#F3F4EF] flex items-center gap-1.5">
                      <Cpu className="w-3.5 h-3.5 text-[#45B58A]" />
                      Embedding Cache Summary
                    </span>
                    <span className="text-[11px] font-medium text-[#45B58A]">Active</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px] font-mono tabular-nums">
                    <div className="p-2.5 rounded-lg bg-[#161B18] border border-[#252E27]">
                      <span className="block text-[#6D7870]">Match Cache TTL</span>
                      <span className="text-[#F3F4EF] font-medium">30s</span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-[#161B18] border border-[#252E27]">
                      <span className="block text-[#6D7870]">Image Cache</span>
                      <span className="text-[#F3F4EF] font-medium">
                        {telemetry.aiServiceCache?.imageCacheEntries ?? "LRU"}
                      </span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-[#161B18] border border-[#252E27]">
                      <span className="block text-[#6D7870]">Text Cache</span>
                      <span className="text-[#F3F4EF] font-medium">
                        {telemetry.aiServiceCache?.textCacheEntries ?? "LRU"}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-[#101311] border border-[#252E27]">
                <span className="text-[11px] font-medium text-[#45B58A] block mb-1">
                  Baseline Formula
                </span>
                <code className="text-xs sm:text-sm font-mono block text-[#F3F4EF] tabular-nums">
                  Score = 0.40(S_img) + 0.25(S_txt) + 0.15(S_loc) + 0.10(S_time) + 0.10(S_attr)
                </code>
                <p className="text-xs text-[#9AA49C] mt-2">
                  Validated on 350 ground-truth lost and found pairs in the Sylhet benchmark dataset.
                </p>
              </div>

              <div className="space-y-3">
                {weightsSpec.map((w, index) => {
                  const Icon = w.icon;
                  return (
                    <div
                      key={index}
                      className="p-3.5 rounded-xl border border-[#252E27] bg-[#101311] flex flex-col sm:flex-row sm:items-start gap-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-[210px]">
                        <div className="w-8 h-8 rounded-lg bg-[#161B18] border border-[#252E27] text-[#45B58A] flex items-center justify-center shrink-0">
                          <Icon className="w-4 h-4" />
                        </div>
                        <div>
                          <h4 className="text-xs font-semibold text-[#F3F4EF]">{w.factor}</h4>
                          <span className="text-[11px] font-mono text-[#45B58A] tabular-nums">
                            Default: {w.weight}
                          </span>
                        </div>
                      </div>
                      <div className="flex-1 text-xs text-[#9AA49C]">
                        <p className="leading-relaxed">{w.description}</p>
                        <div className="mt-1 text-[11px] text-[#6D7870] font-mono">
                          Model: <span className="text-[#9AA49C]">{w.model}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="p-3.5 rounded-xl bg-[#101311] border border-[#252E27] text-[#9AA49C] flex items-start gap-2.5">
                <ShieldAlert className="w-4 h-4 text-[#45B58A] shrink-0 mt-0.5" />
                <div className="text-xs">
                  <span className="font-semibold text-[#F3F4EF]">Human-in-the-Loop Safeguard:</span>{" "}
                  AI matching ranks candidates only and never approves ownership or releases an item without staff review.
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-[#252E27] bg-[#121614] flex items-center justify-between">
          <span className="text-xs text-[#6D7870] flex items-center gap-1.5">
            <Database className="w-3.5 h-3.5 text-[#45B58A]" />
            Persistent Vector Index
          </span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-medium text-[#F3F4EF] bg-[#1C231E] border border-[#252E27] rounded-lg hover:border-[#38473C] transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
