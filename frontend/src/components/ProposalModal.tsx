"use client";

import React from "react";
import {
  X,
  CheckCircle2,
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
    desc: "Secure user registration, login, logout, and role-based access for Users and Admins with bcrypt password hashing and signed JWT sessions.",
    section: "Module 1: Security & RBAC",
    status: "Completed",
  },
  {
    num: 2,
    title: "Lost & Found Item Reporting",
    desc: "Users can create lost or found reports with item images, descriptions, category, color, date/time, and specific location landmarks.",
    section: "Module 2: Multimodal Ingestion",
    status: "Completed",
  },
  {
    num: 3,
    title: "Item Search & Filtering",
    desc: "Users can search and filter lost and found reports using keywords, categories, dates, locations, and other relevant attributes.",
    section: "Module 3: Fast Query Engine",
    status: "Completed",
  },
  {
    num: 4,
    title: "Photo & Text Item Matching",
    desc: "Compares uploaded photos (OpenCLIP ViT-B/32), item descriptions (Sentence-BERT), Sylhet location, time gap, and brand/color details to rank likely matches.",
    section: "Module 4: Multimodal Matching",
    status: "Completed",
  },
  {
    num: 5,
    title: "Explainable Match Score",
    desc: "Each potential match includes an explainable match score breakdown across visual, textual, location, time, and attribute factors with natural language rationale.",
    section: "Module 5: Explainability Engine",
    status: "Completed",
  },
  {
    num: 6,
    title: "Automatic Match Notifications",
    desc: "Users receive persistent in-app notifications with badge counters when the AI identifies a high-confidence match (≥ 70%) for their report.",
    section: "Module 6: Alert Dispatcher",
    status: "Completed",
  },
  {
    num: 7,
    title: "Privacy-Preserving Ownership Verification",
    desc: "Claimants submit private item details or secret verification answers without publicly exposing sensitive identifying information to other users.",
    section: "Module 7: Verification Guard",
    status: "Completed",
  },
  {
    num: 8,
    title: "Claim & Recovery Management",
    desc: "Users submit and track ownership claims (/my-claims), while the system manages lifecycle status transitions (pending, approved, rejected, claimed).",
    section: "Module 8: Recovery Lifecycle",
    status: "Completed",
  },
  {
    num: 9,
    title: "Admin Dashboard & Moderation",
    desc: "Administrators manage users and reports, conduct side-by-side ownership cross-examination (/admin), review claims, and resolve recovered items.",
    section: "Module 9: Audit & Governance",
    status: "Completed",
  },
  {
    num: 10,
    title: "Location-Based Map & Item Visualization",
    desc: "Users can toggle an interactive Leaflet/OpenStreetMap view with color-coded pins (Red: Lost, Emerald: Found) and direct matching/claim action shortcuts.",
    section: "Module 10: GeoSpatial Cartography",
    status: "Completed",
  },
];

export default function ProposalModal({ isOpen, onClose }: ProposalModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#1E2420]/45 backdrop-blur-sm modal-backdrop-in">
      <div className="relative w-full max-w-4xl bg-[#FAF8F4] rounded-2xl shadow-[0_24px_48px_-12px_rgba(32,39,34,0.18)] border border-[#DDD7CB] overflow-hidden flex flex-col max-h-[92vh] text-[#1E2420] modal-panel-in">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#DDD7CB] bg-[#F3F0EA]">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-[#E2F0E4] text-[#245B45] border border-[#245B45]/15 rounded-xl">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-headline text-lg sm:text-xl font-bold text-[#1E2420]">
                  System Architecture &amp; Engineering Matrix
                </h3>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#E2F0E4] text-[#0B2B1D] border border-[#245B45]/20">
                  10 / 10 Production Modules Complete
                </span>
              </div>
              <p className="text-xs text-[#3F4742]">
                Full-Stack Next.js 16 &bull; Express API &bull; Python FastAPI AI Service &bull; Sylhet, Bangladesh
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close system architecture modal"
            className="p-2 rounded-full text-[#3F4742] hover:text-[#1E2420] hover:bg-[#DDD7CB]/60 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* System Architecture Metadata Card */}
        <div className="px-6 py-4 bg-[#ECE8DE] border-b border-[#DDD7CB]">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="text-[10px] uppercase font-bold tracking-wider text-[#245B45] block">
                Platform Architecture
              </span>
              <h4 className="font-headline text-base sm:text-lg font-bold text-[#1E2420]">
                FindIt — Explainable Multimodal Lost &amp; Found Recovery Platform
              </h4>
              <p className="text-xs italic font-semibold text-[#245B45] mt-0.5">
                &ldquo;Lost it? Find it in Sylhet.&rdquo;
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-[#3F4742] bg-[#FAF8F4] p-3 rounded-xl border border-[#DDD7CB]">
              <div>
                <span className="text-[10px] text-[#3F4742] block font-semibold">Developers</span>
                <div className="space-y-1.5 mt-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <strong className="text-[#1E2420] text-xs">Farhana Nowshin</strong>
                    <span className="text-[#C7C0B1]">&bull;</span>
                    <a
                      href="https://github.com/farhananowshin"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#245B45] hover:underline font-semibold inline-flex items-center gap-0.5 text-[11px]"
                    >
                      GitHub
                      <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                    <span className="text-[#C7C0B1]">&bull;</span>
                    <a
                      href="https://www.linkedin.com/in/farhana-nowshin-b36413298/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#245B45] hover:underline font-semibold inline-flex items-center gap-0.5 text-[11px]"
                    >
                      LinkedIn
                      <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <strong className="text-[#1E2420] text-xs">Adrita Chakraborty</strong>
                    <span className="text-[#C7C0B1]">&bull;</span>
                    <a
                      href="https://github.com/24-adrita"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#245B45] hover:underline font-semibold inline-flex items-center gap-0.5 text-[11px]"
                    >
                      GitHub
                      <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                  </div>
                </div>
              </div>
              <div className="h-8 w-px bg-[#DDD7CB] hidden sm:block" />
              <div>
                <span className="text-[10px] text-[#3F4742] block font-semibold">Core Tech Stack</span>
                <span className="text-[#1E2420] font-medium">Next.js 16 &bull; FastAPI &bull; OpenCLIP</span>
                <br />
                <span className="text-[#3F4742] text-[11px]">S-BERT &bull; MongoDB &bull; Tailwind CSS</span>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Scroll Body */}
        <div className="px-6 py-6 overflow-y-auto space-y-4 flex-1 bg-[#FAF8F4]">
          <div className="flex items-center justify-between text-xs text-[#3F4742] pb-2 border-b border-[#DDD7CB]">
            <span className="font-semibold text-[#1E2420] flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-[#245B45]" />
              Technical Module Breakdown &amp; Deliverables
            </span>
            <span className="text-[#0B2B1D] font-semibold bg-[#E2F0E4] px-2.5 py-0.5 rounded-full border border-[#245B45]/20">
              100% Implemented &amp; Tested
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {PROPOSAL_FEATURES.map((feat) => (
              <div
                key={feat.num}
                className="p-4 rounded-xl border border-[#DDD7CB] bg-[#F3F0EA] hover:border-[#245B45]/40 transition space-y-2 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-lg bg-[#FAF8F4] border border-[#DDD7CB] text-[#245B45] font-extrabold text-xs flex items-center justify-center shrink-0">
                        {feat.num}
                      </span>
                      <h5 className="text-xs font-bold text-[#1E2420] leading-snug">
                        {feat.title}
                      </h5>
                    </div>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#E2F0E4] text-[#0B2B1D] border border-[#245B45]/20 shrink-0">
                      <CheckCircle2 className="w-3 h-3 text-[#245B45]" />
                      {feat.status}
                    </span>
                  </div>
                  <p className="text-xs text-[#3F4742] leading-relaxed pl-8">
                    {feat.desc}
                  </p>
                </div>
                <div className="pt-2 pl-8 border-t border-[#DDD7CB] flex items-center justify-between text-[10px] text-[#3F4742]">
                  <span>{feat.section}</span>
                  <span className="text-[#245B45] font-semibold">Verified Live</span>
                </div>
              </div>
            ))}
          </div>

          {/* Multimodal Formula Box */}
          <div className="p-4 rounded-xl bg-[#F3F0EA] border border-[#DDD7CB] space-y-2">
            <span className="text-xs font-bold text-[#1E2420] flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#245B45]" />
              5-Factor Weighted Matching Formula
            </span>
            <div className="bg-[#FAF8F4] p-3 rounded-lg border border-[#DDD7CB] font-mono text-xs text-[#245B45] text-center font-bold">
              Match Score = w₁·S_image + w₂·S_text + w₃·S_location + w₄·S_time + w₅·S_attributes
            </div>
            <p className="text-xs text-[#3F4742] leading-relaxed">
              Default weights (0.20, 0.30, 0.15, 0.15, 0.20) sum to 1.0 and re-normalize automatically when a photo or timestamp is missing. Evaluated on a 500-item Open Images V7 benchmark (MRR 0.986 on full-gallery hard retrieval) and real-world multi-angle photo pairs.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-[#DDD7CB] bg-[#F3F0EA] flex items-center justify-between">
          <span className="text-xs text-[#3F4742]">
            FindIt &bull; Explainable Lost &amp; Found Platform
          </span>
          <button
            onClick={onClose}
            className="px-5 py-2 text-xs font-semibold text-[#1E2420] bg-[#FAF8F4] border border-[#DDD7CB] rounded-full hover:bg-[#ECE8DE] transition cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
