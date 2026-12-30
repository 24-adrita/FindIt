"use client";

import React, { useState } from "react";
import {
  ChevronDown,
  MapPin,
  Tag,
  Sparkles,
  CheckCircle2,
  ShieldCheck,
  ArrowLeftRight,
} from "lucide-react";

interface MatchFactor {
  label: string;
  score: number;
  note: string;
}

const MATCH_FACTORS: MatchFactor[] = [
  {
    label: "Visual Similarity",
    score: 94,
    note: "Color tone, leather grain, and bi-fold silhouette align across both reports.",
  },
  {
    label: "Description Similarity",
    score: 91,
    note: "Semantic wording matches on matte black leather finish and stitching details.",
  },
  {
    label: "Category Match",
    score: 100,
    note: "Both reports are classified under Personal Belongings.",
  },
  {
    label: "Location Proximity",
    score: 88,
    note: "Reported in Sylhet with the potential match logged in a nearby area.",
  },
];

export default function HeroMatchPreview() {
  const [whyOpen, setWhyOpen] = useState(false);

  return (
    <div
      aria-label="Explainable AI Matching Preview (Illustrative Demo)"
      className="w-full rounded-2xl bg-[#FAF8F4] border border-[#DDD7CB] shadow-[0_24px_48px_-12px_rgba(10,16,13,0.45)] overflow-hidden text-[#1E2420]"
    >
      {/* Top Preview Bar */}
      <div className="px-5 py-3.5 bg-[#ECE8DE] border-b border-[#DDD7CB] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="w-7 h-7 rounded-lg bg-[#245B45] text-[#F5F2EB] flex items-center justify-center shrink-0">
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
          </span>
          <div>
            <p className="font-title text-[13px] font-semibold text-[#1E2420] leading-tight">
              Explainable Match Discovery
            </p>
            <p className="font-body text-[11px] text-[#3F4742]">
              Multimodal comparison &amp; transparent scoring
            </p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FAF8F4] border border-[#DDD7CB] font-label text-[11px] font-medium text-[#3F4742]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#B89B63]" aria-hidden="true" />
          <span>Illustrative Demo</span>
        </span>
      </div>

      {/* Body */}
      <div className="p-5 sm:p-6 space-y-5">
        {/* Two-Panel Item Comparison + Matching Connection */}
        <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-stretch gap-3 sm:gap-2">
          {/* LEFT PANEL: Lost Item */}
          <div className="rounded-xl bg-[#F3F0EA] border border-[#DDD7CB] p-3.5 sm:p-4 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-1.5">
              <span className="font-label text-[10px] font-semibold uppercase tracking-[0.05em] text-[#3F4742] whitespace-nowrap">
                Lost Item
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F9EBD2] border border-[#B89B63]/40 text-[#3B2804] font-label text-[10.5px] font-semibold shrink-0">
                <span className="w-1.5 h-1.5 rounded-full bg-[#B89B63]" aria-hidden="true" />
                Lost
              </span>
            </div>

            <div className="space-y-2">
              <h2 className="font-headline text-[18px] leading-[24px] font-semibold text-[#1E2420]">
                Black Leather Wallet
              </h2>

              <dl className="space-y-1.5 text-[12px]">
                <div className="flex items-center justify-between gap-2 text-[#3F4742]">
                  <dt className="inline-flex items-center gap-1 text-[#545D57]">
                    <Tag className="w-3.5 h-3.5 text-[#245B45] shrink-0" aria-hidden="true" />
                    <span>Category</span>
                  </dt>
                  <dd className="font-medium text-[#1E2420] text-right">
                    Personal Belongings
                  </dd>
                </div>

                <div className="flex items-center justify-between gap-2 text-[#3F4742]">
                  <dt className="inline-flex items-center gap-1 text-[#545D57]">
                    <MapPin className="w-3.5 h-3.5 text-[#245B45] shrink-0" aria-hidden="true" />
                    <span>Location</span>
                  </dt>
                  <dd className="font-medium text-[#1E2420] text-right">Sylhet</dd>
                </div>

                <div className="flex items-center justify-between gap-2 text-[#3F4742] pt-1 border-t border-[#DDD7CB]">
                  <dt className="text-[#545D57]">Status</dt>
                  <dd className="font-semibold text-[#996B1D]">Lost</dd>
                </div>
              </dl>
            </div>
          </div>

          {/* CENTER CONNECTOR */}
          <div
            className="flex sm:flex-col items-center justify-center py-0.5 sm:px-1"
            aria-hidden="true"
          >
            <div className="h-px flex-1 sm:h-auto sm:w-px bg-[#DDD7CB]" />
            <div className="relative mx-2 sm:mx-0 sm:my-2 flex items-center justify-center">
              <span className="absolute inset-0 rounded-full bg-[#245B45]/18 hero-match-ring" />
              <div className="relative w-9 h-9 rounded-full bg-[#245B45] text-[#F5F2EB] border-2 border-[#FAF8F4] shadow-sm flex items-center justify-center">
                <ArrowLeftRight className="w-4 h-4" />
              </div>
            </div>
            <div className="h-px flex-1 sm:h-auto sm:w-px bg-[#DDD7CB]" />
          </div>

          {/* RIGHT PANEL: Potential Found Match */}
          <div className="rounded-xl bg-[#F3F0EA] border border-[#245B45]/30 p-3.5 sm:p-4 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-1.5">
              <span className="font-label text-[10px] font-semibold uppercase tracking-[0.05em] text-[#245B45] whitespace-nowrap">
                Potential Found Match
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#E2F0E4] border border-[#245B45]/25 text-[#0B2B1D] font-label text-[10.5px] font-semibold shrink-0">
                <span className="w-1.5 h-1.5 rounded-full bg-[#245B45]" aria-hidden="true" />
                Found
              </span>
            </div>

            <div className="space-y-2">
              <h2 className="font-headline text-[18px] leading-[24px] font-semibold text-[#1E2420]">
                Black Leather Wallet
              </h2>

              <dl className="space-y-1.5 text-[12px]">
                <div className="flex items-center justify-between gap-2 text-[#3F4742]">
                  <dt className="inline-flex items-center gap-1 text-[#545D57]">
                    <Tag className="w-3.5 h-3.5 text-[#245B45] shrink-0" aria-hidden="true" />
                    <span>Category</span>
                  </dt>
                  <dd className="font-medium text-[#1E2420] text-right">
                    Personal Belongings
                  </dd>
                </div>

                <div className="flex items-center justify-between gap-2 text-[#3F4742]">
                  <dt className="inline-flex items-center gap-1 text-[#545D57]">
                    <MapPin className="w-3.5 h-3.5 text-[#245B45] shrink-0" aria-hidden="true" />
                    <span>Location</span>
                  </dt>
                  <dd className="font-medium text-[#1E2420] text-right">Nearby Area</dd>
                </div>

                <div className="flex items-center justify-between gap-2 text-[#3F4742] pt-1 border-t border-[#DDD7CB]">
                  <dt className="text-[#545D57]">Status</dt>
                  <dd className="font-semibold text-[#245B45]">Found</dd>
                </div>
              </dl>
            </div>
          </div>
        </div>

        {/* Overall Match Score Highlight Row */}
        <div className="rounded-xl bg-[#ECE8DE] border border-[#DDD7CB] px-4 py-3.5 flex items-center justify-between gap-4">
          <div className="space-y-0.5 min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-title text-[13px] font-semibold text-[#1E2420]">
                Overall Match Score
              </span>
              <span className="px-2 py-0.5 rounded-full bg-[#FAF8F4] border border-[#DDD7CB] font-label text-[10px] font-medium uppercase tracking-wider text-[#545D57] whitespace-nowrap">
                Demo Preview Value
              </span>
            </div>
            <p className="font-body text-[12px] text-[#3F4742]">
              Illustrative score across visual, semantic text, category &amp; proximity signals
            </p>
          </div>

          <div className="flex items-baseline gap-1.5 shrink-0 pl-2">
            <span className="font-headline text-[30px] leading-none font-semibold text-[#245B45] tabular-nums">
              92%
            </span>
            <span className="font-label text-[11px] font-semibold text-[#245B45] uppercase tracking-wider">
              Match
            </span>
          </div>
        </div>

        {/* Explainable Matching Breakdown */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-[11px] font-label uppercase tracking-wider text-[#545D57]">
            <span>Explainable Factor Breakdown</span>
            <span>Demo Signals</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-3">
            {MATCH_FACTORS.map((factor) => (
              <div key={factor.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-[12px]">
                  <span className="font-medium text-[#1E2420]">{factor.label}</span>
                  <span className="font-semibold text-[#245B45] tabular-nums">
                    {factor.score}%
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-[#ECE8DE] border border-[#DDD7CB]/70 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#245B45] hero-score-bar"
                    style={{ width: `${factor.score}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Expandable "Why this match?" Section */}
        <div className="rounded-xl bg-[#F3F0EA] border border-[#DDD7CB] overflow-hidden">
          <button
            type="button"
            onClick={() => setWhyOpen((prev) => !prev)}
            aria-expanded={whyOpen}
            className="w-full px-4 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-[#ECE8DE]/70 transition-colors duration-150 cursor-pointer"
          >
            <span className="inline-flex items-center gap-2 font-label text-[13px] font-medium text-[#1E2420]">
              <ShieldCheck className="w-4 h-4 text-[#245B45] shrink-0" aria-hidden="true" />
              <span>Why this match?</span>
            </span>
            <span className="inline-flex items-center gap-1.5 font-label text-[12px] text-[#245B45] font-medium">
              <span>{whyOpen ? "Hide details" : "View reasoning"}</span>
              <ChevronDown
                className={`w-4 h-4 transition-transform duration-200 ${
                  whyOpen ? "rotate-180" : ""
                }`}
                aria-hidden="true"
              />
            </span>
          </button>

          {whyOpen && (
            <div className="px-4 pb-3.5 pt-2 border-t border-[#DDD7CB] space-y-2 animate-slide-down">
              <ul className="space-y-1.5 text-[12px] text-[#3F4742]">
                {MATCH_FACTORS.map((factor) => (
                  <li key={factor.label} className="flex items-start gap-2">
                    <CheckCircle2
                      className="w-3.5 h-3.5 text-[#245B45] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>
                      <strong className="text-[#1E2420] font-semibold">
                        {factor.label} ({factor.score}%):
                      </strong>{" "}
                      {factor.note}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="text-[11px] text-[#545D57] pt-1 border-t border-[#DDD7CB]">
                Illustrative preview only. Real claims always require private ownership verification and staff approval before release.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
