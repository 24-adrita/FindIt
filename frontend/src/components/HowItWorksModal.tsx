"use client";

import React, { useState } from "react";
import {
  X,
  Camera,
  Sparkles,
  ShieldCheck,
  MapPin,
  Lock,
  ArrowRight,
} from "lucide-react";
import SafeItemImage from "./SafeItemImage";

interface HowItWorksModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenReport?: (type: "lost" | "found") => void;
  onBrowseFeed?: () => void;
}

export default function HowItWorksModal({
  isOpen,
  onClose,
  onBrowseFeed,
}: HowItWorksModalProps) {
  const [activeStep, setActiveStep] = useState<number>(0);

  if (!isOpen) return null;

  const steps = [
    {
      id: 0,
      tab: "01. Report",
      title: "Upload a photo and tag the Sylhet area",
      description:
        "Lost or found something in Sylhet? Add a photo, pick the neighborhood hub, and publish a report in under a minute.",
      visual: (
        <div className="w-full max-w-sm mx-auto p-4 rounded-xl bg-[#161B18] border border-[#252E27] space-y-3 text-left">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[#9AA49C] flex items-center gap-1.5">
              <Camera className="w-3.5 h-3.5 text-[#45B58A]" />
              New Report
            </span>
            <span className="text-[11px] font-medium text-amber-300">
              Lost Item
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-14 h-14 rounded-lg overflow-hidden border border-[#252E27] bg-[#101311] shrink-0">
              <SafeItemImage
                src="/images/sylhet_cng_wallet.jpg"
                alt="Black Leather Wallet"
                className="w-full h-full object-cover"
                fallback={<Camera className="w-5 h-5 text-[#45B58A]" />}
              />
            </div>
            <div className="min-w-0 space-y-0.5">
              <p className="text-xs font-semibold text-[#F3F4EF] truncate">Black Leather Wallet</p>
              <p className="text-[11px] text-[#9AA49C] flex items-center gap-1 truncate">
                <MapPin className="w-3 h-3 text-[#45B58A] shrink-0" />
                Amberkhana CNG Stand
              </p>
              <p className="text-[11px] text-[#45B58A] font-medium">Sylhet Recovery Network</p>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 1,
      tab: "02. Match",
      title: "Multimodal AI pairs lost and found items",
      description:
        "Our vision and text models compare item photos, descriptions, colors, and Sylhet locations to surface likely matches.",
      visual: (
        <div className="w-full max-w-sm mx-auto p-4 rounded-xl bg-[#161B18] border border-[#252E27] space-y-3 text-left">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[#9AA49C] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#45B58A]" />
              Match Detection
            </span>
            <span className="font-mono text-xs font-semibold text-[#45B58A] tabular-nums">
              96.4% match
            </span>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-[11px] text-[#9AA49C]">
              <span>Photo &amp; Description Similarity</span>
              <span className="font-medium text-[#45B58A]">High Confidence</span>
            </div>
            <div className="w-full h-1.5 bg-[#101311] rounded-full overflow-hidden">
              <div className="h-full bg-[#45B58A] rounded-full w-[96%]" />
            </div>
            <p className="text-[11px] text-[#9AA49C] flex items-center justify-between pt-2 border-t border-[#252E27] tabular-nums">
              <span>Lost #402 · Found #518</span>
              <span className="text-[#45B58A] font-medium">Alert dispatched</span>
            </p>
          </div>
        </div>
      ),
    },
    {
      id: 2,
      tab: "03. Recover",
      title: "Verify ownership and collect safely",
      description:
        "Claimants provide private proof details verified by staff before receiving a QR pickup slip for desk handover.",
      visual: (
        <div className="w-full max-w-sm mx-auto p-4 rounded-xl bg-[#161B18] border border-[#252E27] space-y-3 text-left">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[#9AA49C] flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#45B58A]" />
              Ownership Review
            </span>
            <span className="text-[11px] font-semibold text-[#45B58A]">
              Approved
            </span>
          </div>

          <div className="space-y-1.5 p-2.5 rounded-lg bg-[#101311] border border-[#252E27] text-xs">
            <div className="flex items-center gap-1.5 text-[#F3F4EF] font-medium">
              <Lock className="w-3.5 h-3.5 text-[#45B58A] shrink-0" />
              <span>Private verification confirmed</span>
            </div>
            <p className="text-[11px] text-[#9AA49C] pl-5">
              Ready for pickup · Amberkhana Hub Desk
            </p>
          </div>
        </div>
      ),
    },
  ];

  const current = steps[activeStep];

  const handleNext = () => {
    if (activeStep < 2) {
      setActiveStep((prev) => prev + 1);
    } else {
      onClose();
      onBrowseFeed?.();
    }
  };

  const handlePrev = () => {
    if (activeStep > 0) {
      setActiveStep((prev) => prev - 1);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-lg bg-[#161B18] rounded-2xl border border-[#252E27] overflow-hidden text-[#F3F4EF]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#252E27] bg-[#121614]">
          <div>
            <h3 className="font-display text-base font-semibold text-[#F3F4EF]">How FindIt Works</h3>
            <p className="text-xs text-[#9AA49C]">3-step recovery workflow for Sylhet</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#9AA49C] hover:text-[#F3F4EF] hover:bg-[#1C231E] transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Segmented Step Switcher */}
        <div className="px-6 pt-5">
          <div className="flex items-center gap-1 p-1 bg-[#101311] rounded-xl border border-[#252E27]">
            {steps.map((s, idx) => (
              <button
                key={s.id}
                onClick={() => setActiveStep(idx)}
                className={`flex-1 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  activeStep === idx
                    ? "bg-[#1C231E] text-[#F3F4EF] border border-[#38473C]"
                    : "text-[#9AA49C] hover:text-[#F3F4EF] border border-transparent"
                }`}
              >
                {s.tab}
              </button>
            ))}
          </div>
        </div>

        {/* Stage */}
        <div className="px-6 py-6 space-y-5 text-center">
          <div className="p-4 rounded-xl bg-[#101311] border border-[#252E27] flex items-center justify-center">
            {current.visual}
          </div>

          <div className="space-y-1.5 max-w-sm mx-auto">
            <h4 className="font-display text-base font-semibold text-[#F3F4EF]">{current.title}</h4>
            <p className="text-xs text-[#9AA49C] leading-relaxed">{current.description}</p>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-[#252E27] bg-[#121614] flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className={`h-1.5 rounded-full transition-all duration-200 ${
                  activeStep === i ? "w-5 bg-[#45B58A]" : "w-1.5 bg-[#252E27]"
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            {activeStep > 0 && (
              <button
                type="button"
                onClick={handlePrev}
                className="px-3.5 py-1.5 rounded-lg border border-[#252E27] bg-[#161B18] text-xs font-medium text-[#9AA49C] hover:text-[#F3F4EF] hover:border-[#38473C] transition-colors cursor-pointer"
              >
                Back
              </button>
            )}
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#45B58A] hover:bg-[#3CA37C] text-[#0D120F] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>{activeStep === 2 ? "Explore Feed" : "Next"}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
