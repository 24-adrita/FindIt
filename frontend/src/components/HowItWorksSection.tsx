"use client";

import React, { useState, useEffect, useRef } from "react";
import { Camera, Sparkles, ShieldCheck, ArrowRight } from "lucide-react";

interface HowItWorksSectionProps {
  onOpenReport?: (type: "lost" | "found") => void;
  onExploreFeed?: () => void;
}

export default function HowItWorksSection({
  onOpenReport,
  onExploreFeed,
}: HowItWorksSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const [hasEntered, setHasEntered] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setHasEntered(true);
        }
      },
      {
        threshold: 0.1,
        rootMargin: "0px 0px -40px 0px",
      }
    );

    const currentEl = sectionRef.current;
    if (currentEl) observer.observe(currentEl);

    return () => {
      if (currentEl) observer.unobserve(currentEl);
    };
  }, []);

  const steps = [
    {
      step: "01",
      title: "Snap & Report",
      description: "Upload a photo and tag your Sylhet location in seconds.",
      icon: Camera,
      iconBg: "bg-[#E2F0E4] text-[#0B2B1D]",
      action: () => onOpenReport?.("lost"),
      actionLabel: "Start a report",
    },
    {
      step: "02",
      title: "Smart Matching",
      description: "AI cross-references photos and details across the city.",
      icon: Sparkles,
      iconBg: "bg-[#E2F0E4] text-[#0B2B1D]",
      action: onExploreFeed,
      actionLabel: "Browse live feed",
    },
    {
      step: "03",
      title: "Verify & Recover",
      description: "Answer private proof questions and collect your item safely.",
      icon: ShieldCheck,
      iconBg: "bg-[#F9EBD2] text-[#3B2804]",
      action: onExploreFeed,
      actionLabel: "View items",
    },
  ];

  return (
    <section
      ref={sectionRef}
      id="how-it-works"
      className="border-b border-[#DDD7CB] bg-[#ECE8DE]"
    >
      <div className="max-w-7xl mx-auto px-6 lg:px-12 py-12 lg:py-16 flex flex-col gap-8">
        {/* Section Header */}
        <div className="flex flex-col items-center text-center gap-3 max-w-2xl mx-auto">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FAF8F4] border border-[#DDD7CB] font-label text-[12px] leading-[14px] font-medium uppercase tracking-wider text-[#245B45]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#245B45]" aria-hidden="true" />
            <span>How It Works</span>
          </span>

          <h2 className="font-display text-[28px] leading-[34px] lg:text-[40px] lg:leading-[48px] font-semibold tracking-[-0.4px] text-[#1E2420] text-balance">
            Simple <span className="italic text-[#245B45]">3-Step Recovery</span> in Sylhet
          </h2>

          <p className="font-body text-[14px] leading-[22px] text-[#3F4742] text-pretty">
            A trustworthy, <strong className="text-[#1E2420] font-semibold">community-powered</strong> lost and found network helping people reconnect across Sylhet.
          </p>
        </div>

        {/* 3-Step Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
          {steps.map((item, index) => {
            const Icon = item.icon;
            return (
              <article
                key={item.step}
                onClick={() => item.action?.()}
                style={{ transitionDelay: hasEntered ? `${index * 60}ms` : "0ms" }}
                className={`editorial-card rounded-2xl p-6 flex flex-col justify-between gap-6 cursor-pointer transition-all duration-250 ${
                  hasEntered ? "opacity-100 translate-y-0" : "opacity-95 translate-y-1"
                }`}
              >
                <div className="flex flex-col gap-4">
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-1 rounded-full bg-[#F3F0EA] border border-[#DDD7CB] font-label text-[12px] leading-[14px] font-medium uppercase tracking-wider text-[#3F4742] tabular-nums">
                      Step {item.step}
                    </span>
                    <span
                      className={`w-10 h-10 rounded-xl ${item.iconBg} flex items-center justify-center`}
                    >
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </span>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <h3 className="font-headline text-[24px] leading-[32px] font-semibold text-[#1E2420]">
                      {item.title}
                    </h3>
                    <p className="font-body text-[14px] leading-[22px] text-[#3F4742]">
                      {item.description}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    item.action?.();
                  }}
                  className="self-start inline-flex items-center gap-1.5 font-label text-[13px] font-medium text-[#245B45] hover:text-[#1E2420] transition-colors duration-150 cursor-pointer group"
                >
                  <span>{item.actionLabel}</span>
                  <ArrowRight
                    className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform duration-150"
                    aria-hidden="true"
                  />
                </button>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
