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
        <div className="w-full max-w-sm mx-auto p-4 rounded-xl bg-white border border-[#E8E6DF] shadow-xs space-y-3">
          <div className="flex items-center justify-between text-[12px]">
            <span className="font-semibold text-[#202722] flex items-center gap-1.5">
              <Camera className="w-3.5 h-3.5 text-[#245B45]" />
              New Report
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#FFEFD6] text-[#261900]">
              Lost Item
            </span>
          </div>

          <div className="flex items-center gap-3">
            <img
              src="/images/sylhet_cng_wallet.jpg"
              alt="Wallet"
              className="w-14 h-14 rounded-lg object-cover border border-[#E8E6DF] shrink-0"
            />
            <div className="overflow-hidden space-y-0.5 text-left">
              <p className="font-headline text-[15px] font-semibold text-[#202722] truncate">
                Black Leather Wallet
              </p>
              <p className="text-[12px] text-[#58605B] flex items-center gap-1 truncate">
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
        <div className="w-full max-w-sm mx-auto p-4 rounded-xl bg-white border border-[#E8E6DF] shadow-xs space-y-3">
          <div className="flex items-center justify-between text-[12px]">
            <span className="font-semibold text-[#202722] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#245B45]" />
              Match Found
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#E4F5E4] text-[#002115] tabular-nums">
              96% Match
            </span>
          </div>

          <div className="space-y-2 text-left">
            <div className="flex justify-between text-[12px] text-[#58605B]">
              <span>Photo &amp; Description Similarity</span>
              <span className="font-semibold text-[#245B45]">Strong Match</span>
            </div>
            <div className="w-full h-1.5 bg-[#E8E6DF] rounded-full overflow-hidden">
              <div className="h-full bg-[#245B45] rounded-full w-[96%]" />
            </div>
            <p className="text-[11px] text-[#58605B] flex items-center justify-between pt-1.5 border-t border-[#E8E6DF]">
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
        <div className="w-full max-w-sm mx-auto p-4 rounded-xl bg-white border border-[#E8E6DF] shadow-xs space-y-3 text-left">
          <div className="flex items-center justify-between text-[12px]">
            <span className="font-semibold text-[#202722] flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#245B45]" />
              Ownership Verified
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#E4F5E4] text-[#002115]">
              Approved
            </span>
          </div>

          <div className="space-y-1 p-3 rounded-lg bg-[#F7F6F2] border border-[#E8E6DF] text-[12px]">
            <div className="flex items-center gap-1.5 text-[#202722] font-medium">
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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#202722]/40 backdrop-blur-xs modal-backdrop-in"
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-lg bg-white rounded-2xl shadow-xl border border-[#E8E6DF] overflow-hidden text-[#202722] modal-panel-in"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E8E6DF]">
          <div>
            <h3 className="font-headline text-[20px] font-semibold text-[#202722]">
              How FindIt Works
            </h3>
            <p className="text-[12px] text-[#58605B]">
              Simple 3-step recovery guide for Sylhet
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full border border-[#E8E6DF] text-[#58605B] hover:text-[#202722] hover:bg-[#F2F1ED] flex items-center justify-center transition cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 pt-5">
          <div className="flex items-center gap-1 p-1 bg-[#F2F1ED] rounded-lg border border-[#E8E6DF]">
            {steps.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setActiveStep(idx)}
                className={`flex-1 py-1.5 text-[12px] font-medium rounded-md transition cursor-pointer ${
                  activeStep === idx
                    ? "bg-[#245B45] text-white"
                    : "text-[#58605B] hover:text-[#202722]"
                }`}
              >
                {s.tab}
              </button>
            ))}
          </div>
        </div>

        <div className="px-6 py-6 space-y-5 text-center">
          <div className="p-4 rounded-xl bg-[#F7F6F2] border border-[#E8E6DF] flex items-center justify-center">
            {current.visual}
          </div>

          <div className="space-y-1.5 max-w-sm mx-auto">
            <h4 className="font-headline text-[18px] font-semibold text-[#202722]">
              {current.title}
            </h4>
            <p className="text-[13px] text-[#58605B] leading-relaxed">{current.description}</p>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-[#E8E6DF] bg-[#F7F6F2] flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className={`h-1.5 rounded-full transition-all duration-200 ${
                  activeStep === i ? "w-5 bg-[#245B45]" : "w-1.5 bg-[#E8E6DF]"
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            {activeStep > 0 && (
              <button
                type="button"
                onClick={handlePrev}
                className="px-3.5 py-1.5 rounded-lg border border-[#E8E6DF] bg-white text-[12px] font-medium text-[#202722] hover:bg-[#F2F1ED] transition cursor-pointer"
              >
                Back
              </button>
            )}
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#245B45] hover:bg-[#202722] text-white text-[12px] font-medium transition cursor-pointer"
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
