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
      tab: "1. Snap & Post",
      title: "Add a photo & tag the Sylhet area",
      description:
        "Lost or found something in Sylhet? Upload a picture, select the area, and post in seconds.",
      visual: (
        <div className="w-full max-w-sm mx-auto p-4 rounded-xl bg-[#FAF8F4] border border-[#DDD7CB] shadow-xs space-y-3">
          <div className="flex items-center justify-between text-[12px]">
            <span className="font-semibold text-[#1E2420] flex items-center gap-1.5">
              <Camera className="w-3.5 h-3.5 text-[#245B45]" />
              New Report
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#F9EBD2] text-[#3B2804]">
              Lost Item
            </span>
          </div>

          <div className="flex items-center gap-3">
            <img
              src="/images/sylhet_cng_wallet.jpg"
              alt="Wallet"
              className="w-14 h-14 rounded-lg object-cover border border-[#DDD7CB] shrink-0"
            />
            <div className="overflow-hidden space-y-0.5 text-left">
              <p className="font-headline text-[15px] font-semibold text-[#1E2420] truncate">
                Black Leather Wallet
              </p>
              <p className="text-[12px] text-[#3F4742] flex items-center gap-1 truncate">
                <MapPin className="w-3 h-3 text-[#245B45] shrink-0" />
                Amberkhana Point
              </p>
              <p className="text-[11px] text-[#245B45] font-medium">Active · Sylhet</p>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 1,
      tab: "2. Smart Match",
      title: "FindIt compares photos & details",
      description:
        "Lost and found listings with matching photos, descriptions, and nearby areas are ranked automatically.",
      visual: (
        <div className="w-full max-w-sm mx-auto p-4 rounded-xl bg-[#FAF8F4] border border-[#DDD7CB] shadow-xs space-y-3">
          <div className="flex items-center justify-between text-[12px]">
            <span className="font-semibold text-[#1E2420] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#245B45]" />
              Match Found
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#E2F0E4] text-[#0B2B1D] tabular-nums">
              96% Match
            </span>
          </div>

          <div className="space-y-2 text-left">
            <div className="flex justify-between text-[12px] text-[#3F4742]">
              <span>Photo &amp; Description Similarity</span>
              <span className="font-semibold text-[#245B45]">Strong Match</span>
            </div>
            <div className="w-full h-1.5 bg-[#DDD7CB] rounded-full overflow-hidden">
              <div className="h-full bg-[#245B45] rounded-full w-[96%]" />
            </div>
            <p className="text-[11px] text-[#3F4742] flex items-center justify-between pt-1.5 border-t border-[#DDD7CB]">
              <span>Lost #402 · Found #518</span>
              <span className="text-[#245B45] font-medium">Notification sent</span>
            </p>
          </div>
        </div>
      ),
    },
    {
      id: 2,
      tab: "3. Safe Return",
      title: "Verify ownership & recover safely",
      description:
        "Claimants answer private verification details checked by staff before meeting at a safe Sylhet pickup spot.",
      visual: (
        <div className="w-full max-w-sm mx-auto p-4 rounded-xl bg-[#FAF8F4] border border-[#DDD7CB] shadow-xs space-y-3 text-left">
          <div className="flex items-center justify-between text-[12px]">
            <span className="font-semibold text-[#1E2420] flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#245B45]" />
              Ownership Verified
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#E2F0E4] text-[#0B2B1D]">
              Approved
            </span>
          </div>

          <div className="space-y-1 p-3 rounded-lg bg-[#F3F0EA] border border-[#DDD7CB] text-[12px]">
            <div className="flex items-center gap-1.5 text-[#1E2420] font-medium">
              <Lock className="w-3.5 h-3.5 text-[#245B45] shrink-0" />
              <span>Private verification details confirmed</span>
            </div>
            <p className="text-[11px] text-[#245B45] font-medium pl-5">
              Ready for handover · Zindabazar Point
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
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1E2420]/40 backdrop-blur-xs modal-backdrop-in"
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-lg bg-[#FAF8F4] rounded-2xl shadow-xl border border-[#DDD7CB] overflow-hidden text-[#1E2420] modal-panel-in"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#DDD7CB]">
          <div>
            <h3 className="font-headline text-[20px] font-semibold text-[#1E2420]">
              How FindIt Works
            </h3>
            <p className="text-[12px] text-[#3F4742]">
              Simple 3-step recovery guide for Sylhet
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full border border-[#DDD7CB] text-[#3F4742] hover:text-[#1E2420] hover:bg-[#ECE8DE] flex items-center justify-center transition cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 pt-5">
          <div className="flex items-center gap-1 p-1 bg-[#ECE8DE] rounded-lg border border-[#DDD7CB]">
            {steps.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setActiveStep(idx)}
                className={`flex-1 py-1.5 text-[12px] font-medium rounded-md transition cursor-pointer ${
                  activeStep === idx
                    ? "bg-[#245B45] text-[#F5F2EB]"
                    : "text-[#3F4742] hover:text-[#1E2420]"
                }`}
              >
                {s.tab}
              </button>
            ))}
          </div>
        </div>

        <div className="px-6 py-6 space-y-5 text-center">
          <div className="p-4 rounded-xl bg-[#F3F0EA] border border-[#DDD7CB] flex items-center justify-center">
            {current.visual}
          </div>

          <div className="space-y-1.5 max-w-sm mx-auto">
            <h4 className="font-headline text-[18px] font-semibold text-[#1E2420]">
              {current.title}
            </h4>
            <p className="text-[13px] text-[#3F4742] leading-relaxed">{current.description}</p>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-[#DDD7CB] bg-[#F3F0EA] flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className={`h-1.5 rounded-full transition-all duration-200 ${
                  activeStep === i ? "w-5 bg-[#245B45]" : "w-1.5 bg-[#DDD7CB]"
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            {activeStep > 0 && (
              <button
                type="button"
                onClick={handlePrev}
                className="px-3.5 py-1.5 rounded-lg border border-[#DDD7CB] bg-[#FAF8F4] text-[12px] font-medium text-[#1E2420] hover:bg-[#ECE8DE] transition cursor-pointer"
              >
                Back
              </button>
            )}
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#245B45] hover:bg-[#1E2420] text-[#F5F2EB] text-[12px] font-medium transition cursor-pointer"
            >
              <span>{activeStep === 2 ? "Explore Items" : "Next"}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
