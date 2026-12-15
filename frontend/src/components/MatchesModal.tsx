"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  X,
  Sparkles,
  AlertCircle,
  RefreshCw,
  Info,
  CheckCircle2,
  Tag,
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

  const loadMatches = useCallback(() => {
    if (!lostItem) return;
    const itemId = lostItem._id || lostItem.id;
    if (!itemId) return;

    setLoading(true);
    setError(null);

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
    let active = true;
    Promise.resolve().then(() => {
      if (active) {
        loadMatches();
      }
    });
    return () => {
      active = false;
    };
  }, [isOpen, lostItem, loadMatches]);

  if (!isOpen || !lostItem) return null;

  const getLocationName = (id?: string) => {
    if (!id) return "Sylhet";
    return CAMPUS_LOCATIONS.find((l) => l.id === id)?.name?.split(" (")[0] || id;
  };

  const getScoreStyle = (score: number) => {
    if (score >= 80) return "text-[#45B58A] bg-[#45B58A]/12 border-[#45B58A]/30";
    if (score >= 60) return "text-amber-300 bg-amber-500/12 border-amber-500/30";
    return "text-[#9AA49C] bg-[#161B18] border-[#252E27]";
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-3xl bg-[#161B18] rounded-2xl border border-[#252E27] overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#252E27] bg-[#121614]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#45B58A]/12 text-[#45B58A] border border-[#45B58A]/25 flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-display text-base font-semibold text-[#F3F4EF]">
                Matching Found Items
              </h3>
              <p className="text-xs text-[#9AA49C]">
                Ranked by photo, description, category, and location similarity.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#9AA49C] hover:text-[#F3F4EF] hover:bg-[#1C231E] transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Selected Lost Item Bar */}
        <div className="px-6 py-3 bg-[#101311] border-b border-[#252E27] flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-[#6D7870]">Lost Item:</span>
            <span className="font-semibold text-[#F3F4EF] truncate">{lostItem.title}</span>
          </div>
          <div className="flex items-center gap-2 text-[#9AA49C]">
            {lostItem.category && (
              <span className="capitalize">{lostItem.category.replace("_", " ")}</span>
            )}
            <span aria-hidden="true">·</span>
            <span>{getLocationName(lostItem.location?.campusZone || lostItem.campusLocation)}</span>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1 bg-[#161B18]">
          {loading && (
            <div className="py-14 text-center space-y-3">
              <RefreshCw className="w-7 h-7 text-[#45B58A] animate-spin mx-auto" />
              <div>
                <h4 className="text-sm font-semibold text-[#F3F4EF]">
                  Finding matching items...
                </h4>
                <p className="text-xs text-[#9AA49C] mt-1 max-w-sm mx-auto">
                  Comparing item photos, descriptions, brand, and reported locations.
                </p>
              </div>
            </div>
          )}

          {error && !loading && (
            <div className="p-5 rounded-xl bg-[#101311] border border-[#252E27] text-xs space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 font-semibold text-sm text-[#F3F4EF]">
                  <AlertCircle className="w-4 h-4 text-[#45B58A] shrink-0" />
                  <span>Matching temporarily unavailable</span>
                </div>
                <button
                  type="button"
                  onClick={loadMatches}
                  className="px-3 py-1.5 rounded-lg bg-[#45B58A] hover:bg-[#3CA37C] text-[#0D120F] font-semibold text-xs transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Try Again</span>
                </button>
              </div>
              <p className="text-[#9AA49C] leading-relaxed">
                Could not load automated matches right now. You can still browse all found items in the catalog.
              </p>
            </div>
          )}

          {!loading && !error && matchData && matchData.matches.length === 0 && (
            <div className="py-12 text-center rounded-xl p-8 bg-[#101311] border border-[#252E27] space-y-2">
              <Info className="w-7 h-7 text-[#6D7870] mx-auto" />
              <h4 className="text-sm font-semibold text-[#F3F4EF]">No matching items found yet</h4>
              <p className="text-xs text-[#9AA49C] max-w-xs mx-auto">
                No found items currently match this report. Check back as new found reports arrive.
              </p>
            </div>
          )}

          {!loading && !error && matchData && matchData.matches.length > 0 && (
            <div className="space-y-3.5">
              <div className="text-xs text-[#9AA49C] pb-2 border-b border-[#252E27] tabular-nums">
                Showing top <strong className="text-[#F3F4EF]">{matchData.matches.length}</strong> matching found items
              </div>

              {matchData.matches.map((match: MatchCandidate, index: number) => {
                const rawUrl = match.imageUrls && match.imageUrls.length > 0 ? match.imageUrls[0] : null;
                const imageUrl = resolveImageUrl(rawUrl);
                const scorePercent = Math.round(match.matchScore || match.matchScoreNormalized * 100);

                return (
                  <div
                    key={match.itemId}
                    className="p-4 rounded-xl border border-[#252E27] bg-[#101311] space-y-3 hover:border-[#38473C] transition-colors"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <span className="font-mono text-xs text-[#45B58A] bg-[#161B18] border border-[#252E27] px-2 py-1 rounded-md shrink-0 tabular-nums">
                          #{index + 1}
                        </span>
                        <div className="min-w-0">
                          <h4 className="text-sm font-semibold text-[#F3F4EF] truncate">
                            {match.title}
                          </h4>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5 text-xs text-[#9AA49C]">
                            <span className="capitalize">{match.category.replace("_", " ")}</span>
                            {match.brand && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>{match.brand}</span>
                              </>
                            )}
                            <span aria-hidden="true">·</span>
                            <span>{getLocationName(match.campusZone)}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
                        <span className={`px-2.5 py-1 rounded-md text-xs font-mono font-medium border tabular-nums ${getScoreStyle(scorePercent)}`}>
                          {scorePercent}% match
                        </span>

                        {onClaimCandidate && (
                          <button
                            type="button"
                            onClick={() => onClaimCandidate(match)}
                            className="px-3.5 py-1.5 rounded-lg bg-[#45B58A] hover:bg-[#3CA37C] text-[#0D120F] font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap"
                          >
                            Claim
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3 pt-3 border-t border-[#252E27]">
                      {imageUrl && (
                        <div className="w-20 h-20 rounded-lg overflow-hidden bg-[#161B18] border border-[#252E27] shrink-0">
                          <SafeItemImage
                            src={imageUrl}
                            alt={match.title}
                            className="w-full h-full object-cover"
                            fallback={<Tag className="w-6 h-6 text-[#45B58A]" />}
                          />
                        </div>
                      )}

                      <div className="space-y-2 text-xs text-[#9AA49C] flex-1">
                        {match.explanation && (
                          <p className="text-xs text-[#C7D0C8] leading-relaxed">
                            {match.explanation}
                          </p>
                        )}

                        {match.visualCues && match.visualCues.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {match.visualCues.map((cue, i) => (
                              <span
                                key={i}
                                className="px-2 py-0.5 rounded-md text-[11px] bg-[#161B18] text-[#9AA49C] border border-[#252E27]"
                              >
                                {cue}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="p-3.5 rounded-xl bg-[#101311] border border-[#252E27] text-xs text-[#9AA49C] flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-[#45B58A] shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Recognize your item? Click <strong className="text-[#F3F4EF]">Claim</strong> to submit private ownership verification for staff review.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-[#252E27] bg-[#121614] flex justify-end">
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
