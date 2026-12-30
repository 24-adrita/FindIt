"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  X,
  Sparkles,
  AlertCircle,
  RefreshCw,
  Info,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { StoredItemReport, MatchResponse, MatchCandidate, CAMPUS_LOCATIONS } from "../types/item";
import { fetchMatchesForItem, resolveImageUrl } from "../services/api";
import SafeItemImage from "./SafeItemImage";

interface MatchesModalProps {
  isOpen: boolean;
  onClose: () => void;
  lostItem: StoredItemReport | null;
  onClaimCandidate?: (candidate: MatchCandidate) => void;
}

export default function MatchesModal({
  isOpen,
  onClose,
  lostItem,
  onClaimCandidate,
}: MatchesModalProps) {
  const [matchData, setMatchData] = useState<MatchResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [showLowMatches, setShowLowMatches] = useState<boolean>(false);

  const loadMatches = useCallback(() => {
    if (!lostItem) return;
    const itemId = lostItem._id || lostItem.id;
    if (!itemId) return;

    setLoading(true);
    setMatchData(null);
    setError(null);
    setExpandedIds({});
    setShowLowMatches(false);

    fetchMatchesForItem(itemId)
      .then((data) => {
        setMatchData(data);
        setLoading(false);
      })
      .catch((err: unknown) => {
        const message = err instanceof Error ? err.message : "Could not load matching items.";
        setError(message);
        setLoading(false);
      });
  }, [lostItem]);

  useEffect(() => {
    if (!isOpen || !lostItem) return;
    const timer = setTimeout(() => {
      void loadMatches();
    }, 0);
    return () => clearTimeout(timer);
  }, [isOpen, lostItem, loadMatches]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !lostItem) return null;

  const getLocationName = (id?: string) => {
    if (!id) return "Sylhet";
    return CAMPUS_LOCATIONS.find((l) => l.id === id)?.name?.split(" (")[0] || id;
  };

  const formatExplanation = (raw?: string) => {
    if (!raw) return "";
    let cleaned = raw.trim();

    for (const loc of CAMPUS_LOCATIONS) {
      const shortName = loc.name.split(" (")[0];
      cleaned = cleaned.replace(new RegExp(`\\b${loc.id}\\b`, "gi"), shortName);
    }

    cleaned = cleaned
      .replace(/^Match score\s+[\d.]+%\s+based on:\s*/i, "")
      .replace(/\s*\(\d+%\)/g, "");

    if (!cleaned) return "";
    return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
  };

  const getScoreBadge = (score: number) => {
    if (score >= 70) return "bg-[#E2F0E4] text-[#0B2B1D] border-[#245B45]/25";
    if (score >= 45) return "bg-[#F9EBD2] text-[#3B2804] border-[#B89B63]/40";
    return "bg-[#ECE8DE] text-[#3F4742] border-[#DDD7CB]";
  };

  const getFactorBars = (match: MatchCandidate) => {
    const factors: { key: keyof MatchCandidate["scoreBreakdown"]; label: string }[] = [
      { key: "visual", label: "Photo" },
      { key: "textual", label: "Description" },
      { key: "location", label: "Location" },
      { key: "time", label: "Time" },
      { key: "attribute", label: "Details" },
    ];

    return factors
      .map(({ key, label }) => {
        const fromSub = match.subScores?.[key];
        const fromBreakdown = match.scoreBreakdown?.[key];
        let pct: number | null = null;
        if (typeof fromSub === "number" && !Number.isNaN(fromSub)) {
          pct = Math.round(fromSub);
        } else if (typeof fromBreakdown === "number" && !Number.isNaN(fromBreakdown)) {
          pct = Math.round(fromBreakdown <= 1 ? fromBreakdown * 100 : fromBreakdown);
        }
        return pct !== null ? { key, label, pct: Math.max(0, Math.min(100, pct)) } : null;
      })
      .filter(
        (item): item is { key: keyof MatchCandidate["scoreBreakdown"]; label: string; pct: number } =>
          item !== null
      );
  };

  const toggleBreakdown = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const allMatches = matchData?.matches || [];
  const likelyMatches = allMatches.filter(
    (m) => Math.round(m.matchScore || m.matchScoreNormalized * 100) >= 45
  );
  const lowMatches = allMatches.filter(
    (m) => Math.round(m.matchScore || m.matchScoreNormalized * 100) < 45
  );
  const visibleMatches = showLowMatches ? allMatches : likelyMatches;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1E2420]/40 backdrop-blur-xs modal-backdrop-in"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Matching Items"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-2xl bg-[#FAF8F4] rounded-2xl shadow-xl border border-[#DDD7CB] overflow-hidden flex flex-col max-h-[88vh] modal-panel-in"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#DDD7CB]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 bg-[#E2F0E4] text-[#245B45] rounded-full flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="font-headline text-[22px] font-semibold text-[#1E2420]">
                Explainable AI Matches
              </h3>
              <p className="text-[13px] text-[#3F4742] truncate">
                For <span className="text-[#1E2420] font-medium">{lostItem.title}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-8 h-8 rounded-full border border-[#DDD7CB] text-[#3F4742] hover:text-[#1E2420] hover:bg-[#ECE8DE] flex items-center justify-center transition cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-4 flex-1 bg-[#F3F0EA]">
          {loading && (
            <div className="py-14 text-center space-y-3">
              <RefreshCw className="w-7 h-7 text-[#245B45] animate-spin mx-auto" />
              <div>
                <h4 className="text-[15px] font-semibold text-[#1E2420]">Finding matches...</h4>
                <p className="text-[13px] text-[#3F4742] mt-1">
                  Comparing photos, descriptions, and Sylhet locations.
                </p>
              </div>
            </div>
          )}

          {error && !loading && (
            <div className="p-5 rounded-xl bg-[#FAF8F4] border border-[#DDD7CB] text-[13px] space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 font-semibold text-[#1E2420]">
                  <AlertCircle className="w-4 h-4 text-[#BA1A1A] shrink-0" />
                  <span>Could not load matches right now</span>
                </div>
                <button
                  type="button"
                  onClick={loadMatches}
                  className="px-3 py-1.5 rounded-lg bg-[#245B45] hover:bg-[#1E2420] text-[#F5F2EB] font-medium text-[12px] transition cursor-pointer flex items-center gap-1.5"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Retry</span>
                </button>
              </div>
              <p className="text-[12px] text-[#3F4742]">
                You can still browse all found items directly in the catalog.
              </p>
            </div>
          )}

          {!loading && !error && matchData && visibleMatches.length === 0 && (
            <div className="py-10 text-center rounded-xl p-6 bg-[#FAF8F4] border border-[#DDD7CB] space-y-2.5">
              <Info className="w-7 h-7 text-[#545D57] mx-auto" />
              <h4 className="font-headline text-[18px] font-semibold text-[#1E2420]">
                {allMatches.length === 0
                  ? "No matching items found yet"
                  : "No strong matches found yet"}
              </h4>
              <p className="text-[13px] text-[#3F4742] max-w-xs mx-auto leading-relaxed">
                {allMatches.length === 0
                  ? "Check back later as new found items are reported."
                  : "None of the current found reports closely match this item."}
              </p>
              {lowMatches.length > 0 && !showLowMatches && (
                <button
                  type="button"
                  onClick={() => setShowLowMatches(true)}
                  className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#F3F0EA] hover:bg-[#ECE8DE] border border-[#DDD7CB] text-[12px] font-medium text-[#1E2420] transition cursor-pointer"
                >
                  Show {lowMatches.length} low-similarity{" "}
                  {lowMatches.length === 1 ? "item" : "items"}
                </button>
              )}
            </div>
          )}

          {!loading && !error && visibleMatches.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-[12px] text-[#3F4742]">
                <span>
                  {likelyMatches.length > 0 ? (
                    <>
                      <strong className="text-[#1E2420]">{likelyMatches.length}</strong>{" "}
                      {likelyMatches.length === 1 ? "likely match" : "likely matches"} found
                    </>
                  ) : (
                    <>Showing {visibleMatches.length} low-similarity items</>
                  )}
                </span>
              </div>

              {visibleMatches.map((match: MatchCandidate) => {
                const rawUrl =
                  match.imageUrls && match.imageUrls.length > 0 ? match.imageUrls[0] : null;
                const imageUrl = resolveImageUrl(rawUrl);
                const scorePercent = Math.round(
                  match.matchScore || match.matchScoreNormalized * 100
                );
                const cleanExplanation = formatExplanation(match.explanation);
                const bars = getFactorBars(match);
                const isExpanded = Boolean(expandedIds[match.itemId]);
                const validBrand =
                  match.brand && !/^none$/i.test(match.brand.trim()) ? match.brand.trim() : null;
                const metaParts = [
                  match.category.replace("_", " "),
                  validBrand,
                  getLocationName(match.campusZone),
                ].filter(Boolean);

                return (
                  <div
                    key={match.itemId}
                    className="p-4 rounded-xl border border-[#DDD7CB] bg-[#FAF8F4] shadow-xs space-y-3"
                  >
                    <div className="flex items-start gap-3.5">
                      {imageUrl && (
                        <div className="w-20 h-20 rounded-lg overflow-hidden bg-[#ECE8DE] border border-[#DDD7CB] shrink-0">
                          <SafeItemImage
                            src={imageUrl}
                            alt={match.title}
                            containerClassName="w-full h-full"
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}

                      <div className="flex-1 min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h4 className="font-headline text-[17px] font-semibold text-[#1E2420] leading-snug">
                              {match.title}
                            </h4>
                            <p className="text-[12px] text-[#3F4742] mt-0.5 capitalize truncate">
                              {metaParts.join(" · ")}
                            </p>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <span
                              className={`px-2.5 py-1 rounded-full text-[12px] font-medium border tabular-nums ${getScoreBadge(
                                scorePercent
                              )}`}
                            >
                              {scorePercent}% Match
                            </span>

                            {onClaimCandidate && (
                              <button
                                type="button"
                                onClick={() => onClaimCandidate(match)}
                                className="px-3.5 py-1.5 rounded-lg bg-[#245B45] hover:bg-[#1E2420] text-[#F5F2EB] font-medium text-[12px] transition cursor-pointer"
                              >
                                Claim
                              </button>
                            )}
                          </div>
                        </div>

                        {cleanExplanation && (
                          <p className="text-[13px] text-[#3F4742] leading-relaxed">
                            {cleanExplanation}
                          </p>
                        )}

                        {bars.length > 0 && (
                          <div className="pt-1">
                            <button
                              type="button"
                              onClick={() => toggleBreakdown(match.itemId)}
                              className="inline-flex items-center gap-1 text-[12px] font-medium text-[#245B45] hover:text-[#1E2420] transition cursor-pointer"
                            >
                              <span>{isExpanded ? "Hide score details" : "Score details"}</span>
                              {isExpanded ? (
                                <ChevronUp className="w-3.5 h-3.5" />
                              ) : (
                                <ChevronDown className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {isExpanded && bars.length > 0 && (
                      <div className="pt-3 border-t border-[#DDD7CB] grid grid-cols-2 sm:grid-cols-5 gap-3">
                        {bars.map((bar) => (
                          <div key={bar.key} className="space-y-1">
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="text-[#3F4742]">{bar.label}</span>
                              <span className="font-semibold text-[#1E2420] tabular-nums">
                                {bar.pct}%
                              </span>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-[#DDD7CB] overflow-hidden">
                              <div
                                className="h-full rounded-full bg-[#245B45] transition-all duration-300"
                                style={{ width: `${bar.pct}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}

              {lowMatches.length > 0 && likelyMatches.length > 0 && (
                <div className="pt-1 text-center">
                  <button
                    type="button"
                    onClick={() => setShowLowMatches((prev) => !prev)}
                    className="text-[12px] font-medium text-[#3F4742] hover:text-[#1E2420] transition cursor-pointer"
                  >
                    {showLowMatches
                      ? "Hide low-similarity items"
                      : `Show ${lowMatches.length} lower-similarity ${
                          lowMatches.length === 1 ? "item" : "items"
                        }`}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-[#DDD7CB] bg-[#FAF8F4] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-[13px] font-medium text-[#1E2420] bg-[#F3F0EA] border border-[#DDD7CB] rounded-lg hover:bg-[#ECE8DE] transition cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
