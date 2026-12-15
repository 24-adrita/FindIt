"use client";

import React from "react";
import Link from "next/link";
import { Lock, Cpu, UserCheck, ArrowRight } from "lucide-react";

export default function AdminPreview() {
  return (
    <section id="admin-preview" className="w-full max-w-6xl mx-auto py-4">
      <div className="rounded-2xl bg-[#161B18] text-[#F3F4EF] p-6 sm:p-10 border border-[#252E27]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-5">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#45B58A]">
                Security &amp; Governance
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F3F4EF]">
                Explainable AI with strict human oversight
              </h2>
              <p className="text-sm text-[#9AA49C] leading-relaxed">
                Automated item release carries risk of false claims. FindIt computes multimodal similarity scores and structured explanations, while administrators retain final authorization over physical handover.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-[#101311] border border-[#252E27] space-y-1.5">
                <div className="flex items-center gap-2 text-[#45B58A] font-semibold text-sm">
                  <Cpu className="w-4 h-4" />
                  Multimodal AI Agent
                </div>
                <p className="text-xs text-[#9AA49C] leading-relaxed">
                  Computes OpenCLIP visual vectors, Sentence Transformer text similarity, location proximity, and time decay to rank candidate pairs.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-[#101311] border border-[#252E27] space-y-1.5">
                <div className="flex items-center gap-2 text-[#45B58A] font-semibold text-sm">
                  <UserCheck className="w-4 h-4" />
                  Admin Hand-off Verifier
                </div>
                <p className="text-xs text-[#9AA49C] leading-relaxed">
                  Inspects private verification answers, serial numbers, and credentials before authorizing release from the pickup desk.
                </p>
              </div>
            </div>

            <div>
              <Link
                href="/admin"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#45B58A] hover:bg-[#4EC497] text-[#0D120F] font-semibold text-xs transition-colors"
              >
                <Lock className="w-3.5 h-3.5" />
                Open Admin Verification Portal
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#101311] rounded-xl p-5 border border-[#252E27]">
            <p className="text-[11px] font-mono uppercase tracking-wider text-[#6D7870] mb-4">
              Verification Workflow
            </p>

            <div className="divide-y divide-[#222A24] text-xs">
              <div className="flex items-start gap-3 pb-3.5">
                <span className="font-mono text-xs font-semibold text-[#45B58A] pt-0.5 tabular-nums">
                  01
                </span>
                <div>
                  <p className="font-semibold text-[#F3F4EF]">Multimodal Intake</p>
                  <p className="text-[#9AA49C] text-[11px] mt-0.5">
                    Citizens submit lost or found reports with photos and location across Sylhet hubs.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 py-3.5">
                <span className="font-mono text-xs font-semibold text-[#45B58A] pt-0.5 tabular-nums">
                  02
                </span>
                <div>
                  <p className="font-semibold text-[#F3F4EF]">5-Weight Fusion Scoring</p>
                  <p className="text-[#9AA49C] text-[11px] mt-0.5 font-mono">
                    0.40(Img) + 0.25(Txt) + 0.15(Loc) + 0.10(Time) + 0.10(Attr)
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 pt-3.5">
                <span className="font-mono text-xs font-semibold text-[#45B58A] pt-0.5 tabular-nums">
                  03
                </span>
                <div>
                  <p className="font-semibold text-[#45B58A]">Admin Gatekeeper Review</p>
                  <p className="text-[#9AA49C] text-[11px] mt-0.5">
                    Staff compares private ownership answers and authorizes collection slip release.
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
