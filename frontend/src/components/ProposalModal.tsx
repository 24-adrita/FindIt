"use client";

import React from "react";
import {
  X,
  FileText,
  Sparkles,
  ExternalLink,
  Layers,
} from "lucide-react";

interface ProposalModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const PROPOSAL_FEATURES = [
  {
    num: 1,
    title: "User Authentication & Role Management",
    desc: "User registration, sign-in, and role-based access for Citizens and Admins with bcrypt password hashing and signed JWT sessions.",
    section: "Module 1 · Security & Access",
    status: "Completed",
  },
  {
    num: 2,
    title: "Lost & Found Item Reporting",
    desc: "Submit lost or found reports with item images, descriptions, category, color, date/time, and Sylhet landmarks.",
    section: "Module 2 · Multimodal Intake",
    status: "Completed",
  },
  {
    num: 3,
    title: "Item Search & Filtering",
    desc: "Search and filter lost and found reports using keywords, categories, dates, and Sylhet locations.",
    section: "Module 3 · Query Engine",
    status: "Completed",
  },
  {
    num: 4,
    title: "AI-Powered Multimodal Matching",
    desc: "Analyzes image (OpenCLIP ViT-B/32), text (Sentence Transformers), location, time, and attributes to rank potential matches.",
    section: "Module 4 · Matching Core",
    status: "Completed",
  },
  {
    num: 5,
    title: "Explainable Match Score",
    desc: "Each candidate includes a factor-by-factor similarity breakdown across visual, textual, location, time, and attribute signals.",
    section: "Module 5 · Explainability",
    status: "Completed",
  },
  {
    num: 6,
    title: "Automatic Match Notifications",
    desc: "Users receive real-time in-app notifications when a high-confidence match (≥ 70%) is detected for their report.",
    section: "Module 6 · Alert Dispatcher",
    status: "Completed",
  },
  {
    num: 7,
    title: "Privacy-Preserving Ownership Verification",
    desc: "Claimants submit private secret verification answers without exposing sensitive details publicly.",
    section: "Module 7 · Verification Guard",
    status: "Completed",
  },
  {
    num: 8,
    title: "Claim & Recovery Management",
    desc: "Track ownership claims and pickup slips with full lifecycle states (pending, approved, rejected, claimed).",
    section: "Module 8 · Recovery Lifecycle",
    status: "Completed",
  },
  {
    num: 9,
    title: "Admin Dashboard & Moderation",
    desc: "Administrators inspect side-by-side claims, review verification evidence, approve pickups, and manage reports.",
    section: "Module 9 · Staff Review",
    status: "Completed",
  },
  {
    num: 10,
    title: "Interactive Map & Location View",
    desc: "Explore lost and found reports on a dark Leaflet map with color-coded markers and direct action controls.",
    section: "Module 10 · Spatial Map",
    status: "Completed",
  },
];

export default function ProposalModal({ isOpen, onClose }: ProposalModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-4xl bg-[#161B18] rounded-2xl border border-[#252E27] overflow-hidden flex flex-col max-h-[92vh] text-[#F3F4EF]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#252E27] bg-[#121614]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[#45B58A]/12 text-[#45B58A] border border-[#45B58A]/25 flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-base sm:text-lg font-semibold text-[#F3F4EF] truncate">
                System Architecture &amp; Specification
              </h3>
              <p className="text-xs text-[#9AA49C] truncate tabular-nums">
                10 / 10 Modules Complete · Next.js · Express API · OpenCLIP &amp; S-BERT
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#9AA49C] hover:text-[#F3F4EF] hover:bg-[#1C231E] transition-colors cursor-pointer shrink-0"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Overview Header */}
        <div className="px-6 py-4 bg-[#101311] border-b border-[#252E27]">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="text-xs font-medium text-[#45B58A] block">
                Platform Architecture
              </span>
              <h4 className="font-display text-sm sm:text-base font-semibold text-[#F3F4EF] mt-0.5">
                FindIt — Explainable Multimodal Lost &amp; Found Recovery Network
              </h4>
              <p className="text-xs text-[#9AA49C] mt-0.5">
                Sylhet Metropolitan Area
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-[#9AA49C] bg-[#161B18] px-4 py-3 rounded-xl border border-[#252E27]">
              <div>
                <span className="text-[11px] text-[#6D7870] block">Lead Developer</span>
                <strong className="text-[#F3F4EF] font-semibold">Farhana Nowshin</strong>
                <div className="flex items-center gap-2 mt-0.5 text-[11px]">
                  <a
                    href="https://github.com/farhananowshin"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#45B58A] hover:underline font-medium flex items-center gap-1"
                  >
                    GitHub
                    <ExternalLink className="w-2.5 h-2.5" />
                  </a>
                  <span className="text-[#252E27]">·</span>
                  <a
                    href="https://www.linkedin.com/in/farhana-nowshin-b36413298/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#45B58A] hover:underline font-medium flex items-center gap-1"
                  >
                    LinkedIn
                    <ExternalLink className="w-2.5 h-2.5" />
                  </a>
                </div>
              </div>
              <div className="h-8 w-px bg-[#252E27] hidden sm:block" />
              <div>
                <span className="text-[11px] text-[#6D7870] block">Core Stack</span>
                <span className="text-[#F3F4EF] font-medium">Next.js · FastAPI · OpenCLIP</span>
                <br />
                <span className="text-[#9AA49C] text-[11px]">S-BERT · MongoDB · Tailwind CSS</span>
              </div>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="px-6 py-6 overflow-y-auto space-y-5 flex-1">
          <div className="flex items-center justify-between text-xs text-[#9AA49C] pb-2 border-b border-[#252E27]">
            <span className="font-medium text-[#F3F4EF] flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#45B58A]" />
              Implemented Modules
            </span>
            <span className="text-[#45B58A] font-medium tabular-nums">
              10 / 10 Verified
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {PROPOSAL_FEATURES.map((feat) => (
              <div
                key={feat.num}
                className="p-4 rounded-xl border border-[#252E27] bg-[#101311] hover:border-[#38473C] transition-colors space-y-2.5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-xs text-[#45B58A] tabular-nums shrink-0">
                        {feat.num.toString().padStart(2, "0")}.
                      </span>
                      <h5 className="text-xs font-semibold text-[#F3F4EF] leading-snug">
                        {feat.title}
                      </h5>
                    </div>
                    <span className="text-[11px] font-medium text-[#45B58A] shrink-0">
                      {feat.status}
                    </span>
                  </div>
                  <p className="text-xs text-[#9AA49C] leading-relaxed pl-6">
                    {feat.desc}
                  </p>
                </div>
                <div className="pt-2 pl-6 border-t border-[#252E27] flex items-center justify-between text-[11px] text-[#6D7870]">
                  <span>{feat.section}</span>
                  <span className="text-[#9AA49C]">Active</span>
                </div>
              </div>
            ))}
          </div>

          <div className="p-4 rounded-xl bg-[#101311] border border-[#252E27] space-y-2">
            <span className="text-xs font-semibold text-[#F3F4EF] flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#45B58A]" />
              Multimodal Weighted Formula
            </span>
            <div className="bg-[#161B18] p-3 rounded-lg border border-[#252E27] font-mono text-xs text-[#45B58A] text-center tabular-nums">
              Match Score = w₁·S_image + w₂·S_text + w₃·S_location + w₄·S_time + w₅·S_attributes
            </div>
            <p className="text-xs text-[#9AA49C] leading-relaxed tabular-nums">
              Default weights (0.40, 0.25, 0.15, 0.10, 0.10) sum to 1.0 and are evaluated against 350 benchmark pairs.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-[#252E27] bg-[#121614] flex items-center justify-between">
          <span className="text-xs text-[#6D7870]">
            CSE 300 Project Specification · Metropolitan University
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
