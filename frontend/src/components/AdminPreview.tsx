"use client";

import React from "react";
import { Lock, Cpu, UserCheck } from "lucide-react";
import Link from "next/link";

export default function AdminPreview() {
  return (
    <section id="admin-preview" className="w-full max-w-6xl mx-auto pt-2 pb-6">
      <div className="rounded-2xl bg-[#FAF8F4] text-[#1E2420] p-8 sm:p-10 border border-[#DDD7CB] shadow-xs">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[12px] font-medium bg-[#E2F0E4] text-[#0B2B1D] mb-4">
          <Lock className="w-3.5 h-3.5 text-[#245B45]" />
          <span>Staff Verification</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <h2 className="font-headline text-[28px] sm:text-[32px] leading-tight font-semibold text-[#1E2420]">
              Smart Matching with <span className="italic text-[#245B45]">Staff Verification</span>
            </h2>
            <p className="font-body text-[15px] text-[#3F4742] leading-relaxed">
              Automated match scores only highlight likely candidates. Before any item is handed over, reviewing staff verify private proof details directly with the owner.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="p-4 rounded-xl bg-[#F3F0EA] border border-[#DDD7CB]">
                <div className="flex items-center gap-2 text-[#245B45] font-semibold text-[14px] mb-1">
                  <Cpu className="w-4 h-4" />
                  <span>Smart Matching</span>
                </div>
                <p className="text-[12px] text-[#3F4742] leading-relaxed">
                  Compares item photos, descriptions, nearby Sylhet areas, and timing to suggest the closest matches.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-[#F3F0EA] border border-[#DDD7CB]">
                <div className="flex items-center gap-2 text-[#245B45] font-semibold text-[14px] mb-1">
                  <UserCheck className="w-4 h-4" />
                  <span>Manual Review</span>
                </div>
                <p className="text-[12px] text-[#3F4742] leading-relaxed">
                  Staff review private verification answers and authorize safe pickup once ownership is confirmed.
                </p>
              </div>
            </div>

            <div className="pt-2">
              <Link
                href="/admin"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#245B45] hover:bg-[#1E2420] text-[#F5F2EB] font-medium text-[13px] transition"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Open Admin Verification Portal &rarr;</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#F3F0EA] rounded-xl p-5 border border-[#DDD7CB]">
            <span className="text-[11px] uppercase text-[#3F4742] block mb-3 font-semibold tracking-wider">
              How Verification Works
            </span>

            <div className="space-y-3 text-[12px]">
              <div className="flex items-start gap-3 p-3 rounded-xl bg-[#FAF8F4] border border-[#DDD7CB]">
                <span className="w-5 h-5 rounded-full bg-[#E2F0E4] text-[#0B2B1D] flex items-center justify-center font-semibold text-[11px] shrink-0">
                  1
                </span>
                <div>
                  <span className="font-semibold text-[#1E2420]">Item Reported</span>
                  <p className="text-[#3F4742] text-[12px]">
                    Member posts lost or found item with photos and area in Sylhet.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 rounded-xl bg-[#FAF8F4] border border-[#DDD7CB]">
                <span className="w-5 h-5 rounded-full bg-[#E2F0E4] text-[#0B2B1D] flex items-center justify-center font-semibold text-[11px] shrink-0">
                  2
                </span>
                <div>
                  <span className="font-semibold text-[#1E2420]">Similarity Scoring</span>
                  <p className="text-[#3F4742] text-[12px]">
                    0.20 Photo + 0.30 Text + 0.15 Area + 0.15 Time + 0.20 Details.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 rounded-xl bg-[#E2F0E4]/45 border border-[#245B45]/25">
                <span className="w-5 h-5 rounded-full bg-[#245B45] text-[#F5F2EB] flex items-center justify-center font-semibold text-[11px] shrink-0">
                  3
                </span>
                <div>
                  <span className="font-semibold text-[#245B45]">Staff Approval</span>
                  <p className="text-[#3F4742] text-[12px]">
                    Staff verify private details with the owner before handover.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
