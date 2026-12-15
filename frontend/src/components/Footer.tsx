"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Compass, Shield, X, Lock, FileText } from "lucide-react";
import WeightsModal from "./WeightsModal";
import ProposalModal from "./ProposalModal";

interface FooterProps {
  onOpenProposal?: () => void;
  onOpenWeights?: () => void;
}

export default function Footer({ onOpenProposal, onOpenWeights }: FooterProps) {
  const [legalModal, setLegalModal] = useState<"privacy" | "terms" | null>(null);
  const [localWeightsOpen, setLocalWeightsOpen] = useState(false);
  const [localProposalOpen, setLocalProposalOpen] = useState(false);

  const handleOpenWeights = () => {
    if (onOpenWeights) onOpenWeights();
    else setLocalWeightsOpen(true);
  };

  const handleOpenProposal = () => {
    if (onOpenProposal) onOpenProposal();
    else setLocalProposalOpen(true);
  };

  return (
    <>
      <footer className="w-full border-t border-[#252E27] bg-[#101311] text-[#9AA49C] pt-10 pb-8 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-8 border-b border-[#1D241F]">
            {/* Brand summary */}
            <div className="md:col-span-5 space-y-3">
              <div className="flex items-center gap-2.5">
                <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#161B18] border border-[#252E27] text-[#45B58A]">
                  <Compass className="w-4 h-4" />
                </span>
                <span className="font-display text-base font-bold tracking-tight text-[#F3F4EF]">
                  Find<span className="text-[#45B58A]">It</span>
                </span>
              </div>
              <p className="text-xs text-[#7E8980] leading-relaxed max-w-sm">
                Explainable multimodal lost &amp; found recovery network for the Sylhet Metropolitan Area.
              </p>
            </div>

            {/* Links */}
            <div className="md:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-6 text-xs">
              <div className="space-y-2.5">
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#6D7870]">
                  Platform
                </h3>
                <ul className="space-y-2 text-[#9AA49C]">
                  <li>
                    <Link href="/explore" className="hover:text-[#F3F4EF] transition-colors">
                      Explore Items
                    </Link>
                  </li>
                  <li>
                    <Link href="/#report-lost" className="hover:text-[#F3F4EF] transition-colors">
                      Report Lost Item
                    </Link>
                  </li>
                  <li>
                    <Link href="/#report-found" className="hover:text-[#F3F4EF] transition-colors">
                      Report Found Item
                    </Link>
                  </li>
                  <li>
                    <Link href="/map" className="hover:text-[#F3F4EF] transition-colors">
                      Interactive Map
                    </Link>
                  </li>
                  <li>
                    <Link href="/benchmark" className="text-[#45B58A] hover:text-[#62CCA3] font-medium transition-colors">
                      AI Benchmark
                    </Link>
                  </li>
                </ul>
              </div>

              <div className="space-y-2.5">
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#6D7870]">
                  Matching Engine
                </h3>
                <ul className="space-y-2 text-[#9AA49C]">
                  <li>
                    <button
                      type="button"
                      onClick={handleOpenWeights}
                      className="hover:text-[#F3F4EF] transition-colors cursor-pointer text-left"
                    >
                      OpenCLIP Vision
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={handleOpenWeights}
                      className="hover:text-[#F3F4EF] transition-colors cursor-pointer text-left"
                    >
                      S-BERT Semantics
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={handleOpenWeights}
                      className="hover:text-[#F3F4EF] transition-colors cursor-pointer text-left"
                    >
                      Spatiotemporal Weights
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={handleOpenProposal}
                      className="text-[#45B58A] hover:text-[#62CCA3] font-medium transition-colors cursor-pointer text-left"
                    >
                      System Architecture
                    </button>
                  </li>
                </ul>
              </div>

              <div className="space-y-2.5">
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#6D7870]">
                  Project
                </h3>
                <div className="space-y-1.5 text-[#9AA49C]">
                  <p className="font-medium text-[#F3F4EF]">Farhana Nowshin</p>
                  <p className="text-[11px] text-[#6D7870]">CSE, Metropolitan University</p>
                  <div className="flex items-center gap-2.5 pt-1">
                    <a
                      href="https://github.com/farhananowshin"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-[#F3F4EF] transition-colors"
                    >
                      GitHub
                    </a>
                    <span className="text-[#252E27]">&middot;</span>
                    <a
                      href="https://www.linkedin.com/in/farhana-nowshin-b36413298/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-[#F3F4EF] transition-colors"
                    >
                      LinkedIn
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-[#6D7870]">
            <p>&copy; 2026 FindIt. Sylhet, Bangladesh.</p>

            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setLegalModal("privacy")}
                className="hover:text-[#F3F4EF] transition-colors cursor-pointer"
              >
                Privacy Policy
              </button>
              <button
                type="button"
                onClick={() => setLegalModal("terms")}
                className="hover:text-[#F3F4EF] transition-colors cursor-pointer"
              >
                Terms of Service
              </button>
              <span className="inline-flex items-center gap-1 text-[#45B58A]">
                <Shield className="w-3 h-3" />
                Verified Ownership
              </span>
            </div>
          </div>
        </div>
      </footer>

      {legalModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 linear-modal-backdrop">
          <div className="relative w-full max-w-lg bg-[#161B18] text-[#F3F4EF] rounded-2xl border border-[#252E27] linear-modal-container overflow-hidden flex flex-col max-h-[85vh]">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#252E27]">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-[#1C231E] text-[#45B58A] border border-[#252E27]">
                  {legalModal === "privacy" ? (
                    <Lock className="w-4 h-4" />
                  ) : (
                    <FileText className="w-4 h-4" />
                  )}
                </div>
                <h3 className="text-base font-semibold text-[#F3F4EF]">
                  {legalModal === "privacy" ? "Privacy & Verification Policy" : "Platform Terms of Service"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="p-1.5 rounded-lg text-[#9AA49C] hover:text-[#F3F4EF] hover:bg-[#1C231E] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 text-xs text-[#9AA49C] leading-relaxed">
              {legalModal === "privacy" ? (
                <>
                  <div className="p-3.5 rounded-xl bg-[#101311] border border-[#252E27] text-[#F3F4EF] font-medium">
                    FindIt uses privacy-preserving ownership verification. Sensitive identifying details are never shown publicly.
                  </div>
                  <h4 className="font-semibold text-[#F3F4EF] text-sm">1. Secret Question &amp; Verification Shield</h4>
                  <p>
                    When a found item is submitted, unique identifying answers (serial numbers, wallpaper descriptions, private markings) are stored securely. Claimants must answer these privately without seeing the answer upfront.
                  </p>
                  <h4 className="font-semibold text-[#F3F4EF] text-sm">2. Contact Information Security</h4>
                  <p>
                    Personal phone numbers and contact email addresses are masked by default and only disclosed to authenticated administrators or once a claim has been verified and approved.
                  </p>
                  <h4 className="font-semibold text-[#F3F4EF] text-sm">3. Multimodal Vector Processing</h4>
                  <p>
                    Photographs and item descriptions are transformed into mathematical vector embeddings (512-dim visual, 384-dim textual) for similarity computation.
                  </p>
                </>
              ) : (
                <>
                  <div className="p-3.5 rounded-xl bg-[#101311] border border-[#252E27] text-[#F3F4EF] font-medium">
                    FindIt operates as a community recovery network for citizens across the Sylhet Metropolitan Area.
                  </div>
                  <h4 className="font-semibold text-[#F3F4EF] text-sm">1. Community Good Samaritan Guidelines</h4>
                  <p>
                    All items turned in should be treated with care. When finding electronics, wallets, or official documents, submit a report promptly to facilitate safe return.
                  </p>
                  <h4 className="font-semibold text-[#F3F4EF] text-sm">2. Safe Handover Points in Sylhet</h4>
                  <p>
                    Physical handovers take place at designated civic reception desks and verified collection points in Zindabazar, Amberkhana, and Shibganj.
                  </p>
                  <h4 className="font-semibold text-[#F3F4EF] text-sm">3. Fraud Prevention</h4>
                  <p>
                    Submitting false claims or impersonating rightful owners is strictly prohibited and subject to account suspension.
                  </p>
                </>
              )}
            </div>

            <div className="px-6 py-4 border-t border-[#252E27] flex justify-end">
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="px-4 py-2 rounded-lg bg-[#45B58A] hover:bg-[#4EC497] text-[#0D120F] font-semibold text-xs transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <WeightsModal
        isOpen={localWeightsOpen}
        onClose={() => setLocalWeightsOpen(false)}
      />

      <ProposalModal
        isOpen={localProposalOpen}
        onClose={() => setLocalProposalOpen(false)}
      />
    </>
  );
}
