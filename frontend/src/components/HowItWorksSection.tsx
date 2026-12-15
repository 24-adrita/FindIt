"use client";

import React from "react";
import { Camera, Sparkles, ShieldCheck, ArrowRight } from "lucide-react";

interface HowItWorksSectionProps {
  onOpenReport?: (type: "lost" | "found") => void;
  onExploreFeed?: () => void;
}

export default function HowItWorksSection({
  onOpenReport,
  onExploreFeed,
}: HowItWorksSectionProps) {
  const steps = [
    {
      step: "01",
      title: "Snap & Report",
      description: "Upload a clear photo, add distinguishing details, and pin the Sylhet location.",
      icon: Camera,
      action: () => onOpenReport?.("lost"),
      actionLabel: "Start a report",
    },
    {
      step: "02",
      title: "Multimodal Matching",
      description: "Visual, text, and spatiotemporal scoring pairs lost reports with found turn-ins.",
      icon: Sparkles,
      action: onExploreFeed,
      actionLabel: "Browse live feed",
    },
    {
      step: "03",
      title: "Verify & Recover",
      description: "Answer private verification prompts and collect your item at a verified hub.",
      icon: ShieldCheck,
      action: onExploreFeed,
      actionLabel: "View recovery steps",
    },
  ];

  return (
    <section id="how-it-works" className="py-16 sm:py-20 bg-[#101311] border-b border-[#252E27]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#45B58A]">
            How It Works
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#F3F4EF] tracking-tight">
            Three steps to recover lost belongings
          </h2>
          <p className="text-sm text-[#9AA49C] leading-relaxed">
            Built for citizens across Sylhet with privacy-first verification before physical handover.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {steps.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.step}
                type="button"
                onClick={() => item.action?.()}
                className="group text-left rounded-2xl p-6 bg-[#161B18] border border-[#252E27] hover:border-[#38473C] hover:bg-[#19201B] transition-colors flex flex-col justify-between gap-6 cursor-pointer"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-[#6D7870] tabular-nums">
                      {item.step}
                    </span>
                    <span className="w-9 h-9 rounded-lg bg-[#101311] border border-[#252E27] text-[#45B58A] flex items-center justify-center">
                      <Icon className="w-4 h-4" />
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <h3 className="font-display text-lg font-semibold text-[#F3F4EF]">
                      {item.title}
                    </h3>
                    <p className="text-sm text-[#9AA49C] leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </div>

                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#45B58A]">
                  <span>{item.actionLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
