"use client";

import React, { useState } from "react";
import Link from "next/link";
import { X, Lock, FileText } from "lucide-react";
import WeightsModal from "./WeightsModal";
import ScrollReveal from "./ScrollReveal";

interface FooterProps {
  onOpenProposal?: () => void;
  onOpenWeights?: () => void;
}

export default function Footer({ onOpenWeights }: FooterProps) {
  const [legalModal, setLegalModal] = useState<"privacy" | "terms" | null>(null);
  const [internalWeightsOpen, setInternalWeightsOpen] = useState(false);

  const handleOpenWeights = () => {
    if (onOpenWeights) {
      onOpenWeights();
    } else {
      setInternalWeightsOpen(true);
    }
  };

  return (
    <>
      <footer className="w-full border-t border-[#DDD7CB] bg-[#FAF8F4] text-[#3F4742] mt-auto">
        <ScrollReveal className="max-w-7xl mx-auto px-6 lg:px-12 py-10">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-10">
            {/* Brand Summary */}
            <div className="space-y-2.5 max-w-xs">
              <Link href="/" className="inline-flex items-center gap-2.5 group">
                <span className="w-8 h-8 rounded-full bg-[#245B45] text-[#F5F2EB] flex items-center justify-center shrink-0">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.75" />
                    <path
                      d="M15.8 8.2L13.6 13.6L8.2 15.8L10.4 10.4L15.8 8.2Z"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinejoin="round"
                    />
                    <circle cx="12" cy="12" r="1.25" fill="currentColor" />
                  </svg>
                </span>
                <span className="font-headline text-[20px] font-semibold tracking-tight text-[#1E2420]">
                  Find<span className="italic text-[#245B45]">It</span>
                </span>
              </Link>
              <p className="text-[13px] text-[#3F4742] leading-relaxed">
                Trusted AI-powered lost &amp; found recovery platform for Sylhet.
              </p>
            </div>

            {/* Navigation Columns */}
            <div className="flex flex-wrap gap-x-12 gap-y-6 text-[13px]">
              <div className="space-y-2.5">
                <h3 className="text-[12px] font-semibold uppercase tracking-wider text-[#1E2420]">
                  Explore
                </h3>
                <ul className="space-y-2 text-[#3F4742]">
                  <li>
                    <Link href="/explore" className="hover:text-[#245B45] transition-colors">
                      Browse Items
                    </Link>
                  </li>
                  <li>
                    <Link href="/map" className="hover:text-[#245B45] transition-colors">
                      Interactive Map
                    </Link>
                  </li>
                  <li>
                    <Link href="/#how-it-works" className="hover:text-[#245B45] transition-colors">
                      How It Works
                    </Link>
                  </li>
                </ul>
              </div>

              <div className="space-y-2.5">
                <h3 className="text-[12px] font-semibold uppercase tracking-wider text-[#1E2420]">
                  Report
                </h3>
                <ul className="space-y-2 text-[#3F4742]">
                  <li>
                    <Link href="/?report=lost" className="hover:text-[#245B45] transition-colors">
                      Report Lost Item
                    </Link>
                  </li>
                  <li>
                    <Link href="/?report=found" className="hover:text-[#245B45] transition-colors">
                      Report Found Item
                    </Link>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={handleOpenWeights}
                      className="hover:text-[#245B45] transition-colors cursor-pointer text-left"
                    >
                      How Matching Works
                    </button>
                  </li>
                </ul>
              </div>

              <div className="space-y-2.5">
                <h3 className="text-[12px] font-semibold uppercase tracking-wider text-[#1E2420]">
                  Built by
                </h3>
                <div className="space-y-2 text-[#3F4742]">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[#1E2420] font-medium">Farhana Nowshin</span>
                    <span className="text-[#DDD7CB]">·</span>
                    <a
                      href="https://github.com/farhananowshin"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-[#245B45] transition-colors"
                    >
                      GitHub
                    </a>
                    <span className="text-[#DDD7CB]">·</span>
                    <a
                      href="https://www.linkedin.com/in/farhana-nowshin-b36413298/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-[#245B45] transition-colors"
                    >
                      LinkedIn
                    </a>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[#1E2420] font-medium">Adrita Chakraborty</span>
                    <span className="text-[#DDD7CB]">·</span>
                    <a
                      href="https://github.com/24-adrita"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-[#245B45] transition-colors"
                    >
                      GitHub
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Legal Row */}
          <div className="mt-8 pt-6 border-t border-[#DDD7CB] flex flex-col sm:flex-row items-center justify-between gap-3 text-[12px] text-[#545D57]">
            <p>&copy; 2026 FindIt · Sylhet, Bangladesh</p>

            <div className="flex items-center gap-5">
              <button
                type="button"
                onClick={() => setLegalModal("privacy")}
                className="hover:text-[#1E2420] transition-colors cursor-pointer"
              >
                Verification Privacy
              </button>
              <span className="text-[#DDD7CB]">·</span>
              <button
                type="button"
                onClick={() => setLegalModal("terms")}
                className="hover:text-[#1E2420] transition-colors cursor-pointer"
              >
                Terms of Service
              </button>
            </div>
          </div>
        </ScrollReveal>
      </footer>

      {/* Privacy & Terms Modal */}
      {legalModal && (
        <div
          onClick={() => setLegalModal(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1E2420]/40 backdrop-blur-xs modal-backdrop-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            className="relative w-full max-w-lg bg-[#FAF8F4] text-[#1E2420] rounded-2xl shadow-xl border border-[#DDD7CB] overflow-hidden flex flex-col max-h-[85vh] modal-panel-in"
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#DDD7CB] bg-[#F3F0EA]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#E2F0E4] text-[#245B45] flex items-center justify-center">
                  {legalModal === "privacy" ? (
                    <Lock className="w-4 h-4" />
                  ) : (
                    <FileText className="w-4 h-4" />
                  )}
                </div>
                <h3 className="font-headline text-[20px] font-semibold text-[#1E2420]">
                  {legalModal === "privacy" ? "Verification Privacy" : "Terms of Service"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="w-8 h-8 rounded-full border border-[#DDD7CB] bg-[#FAF8F4] text-[#3F4742] hover:text-[#1E2420] flex items-center justify-center transition cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 text-[14px] text-[#3F4742] leading-relaxed">
              {legalModal === "privacy" ? (
                <>
                  <p className="p-3.5 rounded-xl bg-[#E2F0E4]/45 border border-[#245B45]/20 text-[#0B2B1D] font-medium">
                    Sensitive ownership proof details are kept private and are never shown publicly.
                  </p>
                  <div className="space-y-1">
                    <h4 className="font-semibold text-[#1E2420]">1. Private Verification Answers</h4>
                    <p>
                      Secret identifying details on found items (such as serial numbers or unique marks) are stored securely and only checked when someone submits a claim.
                    </p>
                  </div>
                  <div className="space-y-1">
                    <h4 className="font-semibold text-[#1E2420]">2. Contact Privacy</h4>
                    <p>
                      Phone numbers and email addresses stay hidden by default and are shared only for approved handovers.
                    </p>
                  </div>
                  <div className="space-y-1">
                    <h4 className="font-semibold text-[#1E2420]">3. Image &amp; Text Matching</h4>
                    <p>
                      Uploaded photos and item descriptions are used solely to calculate item match similarity within FindIt.
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <p className="p-3.5 rounded-xl bg-[#ECE8DE] border border-[#DDD7CB] text-[#1E2420] font-medium">
                    FindIt helps people in Sylhet report and return lost belongings safely.
                  </p>
                  <div className="space-y-1">
                    <h4 className="font-semibold text-[#1E2420]">1. Accurate Reporting</h4>
                    <p>
                      Please provide clear, honest details when reporting lost or found items so rightful owners can be verified quickly.
                    </p>
                  </div>
                  <div className="space-y-1">
                    <h4 className="font-semibold text-[#1E2420]">2. Safe Handover</h4>
                    <p>
                      Meet at safe, well-lit public places in Sylhet (such as Zindabazar or Amberkhana) when returning items.
                    </p>
                  </div>
                  <div className="space-y-1">
                    <h4 className="font-semibold text-[#1E2420]">3. False Claims</h4>
                    <p>
                      Submitting false ownership claims is prohibited and may result in account suspension.
                    </p>
                  </div>
                </>
              )}
            </div>

            <div className="px-6 py-3.5 border-t border-[#DDD7CB] bg-[#F3F0EA] flex justify-end">
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="px-4 py-2 rounded-lg bg-[#245B45] hover:bg-[#1E2420] text-[#F5F2EB] font-medium text-[12px] transition cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {!onOpenWeights && (
        <WeightsModal
          isOpen={internalWeightsOpen}
          onClose={() => setInternalWeightsOpen(false)}
        />
      )}
    </>
  );
}
