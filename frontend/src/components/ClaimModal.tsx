"use client";

import React, { useState } from "react";
import {
  X,
  ShieldAlert,
  Lock,
  FileText,
  KeyRound,
  CheckCircle2,
  AlertCircle,
  Calendar,
  MapPin,
  Tag,
} from "lucide-react";
import { StoredItemReport } from "../types/item";
import { submitClaim } from "../services/api";
import { useAuth } from "../context/AuthContext";
import SafeItemImage from "./SafeItemImage";

interface ClaimModalProps {
  item: StoredItemReport | null;
  isOpen: boolean;
  onClose: () => void;
  onClaimSubmitted?: () => void;
}

export default function ClaimModal({
  item,
  isOpen,
  onClose,
  onClaimSubmitted,
}: ClaimModalProps) {
  const { user, token } = useAuth();
  const [secretAnswer, setSecretAnswer] = useState("");
  const [proofDetails, setProofDetails] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);

  if (!isOpen || !item) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      setError("You must be signed in to file an ownership claim.");
      return;
    }

    if (!secretAnswer.trim() || !proofDetails.trim()) {
      setError("Please fill in both the secret verification answer and proof details.");
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      await submitClaim(
        {
          itemId: item._id || item.id,
          secretVerificationAnswer: secretAnswer.trim(),
          proofDetails: proofDetails.trim(),
        },
        token
      );

      setIsSuccess(true);
      if (onClaimSubmitted) {
        onClaimSubmitted();
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to submit ownership claim.";
      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setSecretAnswer("");
    setProofDetails("");
    setError(null);
    setIsSuccess(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-xl bg-[#161B18] rounded-2xl border border-[#252E27] overflow-hidden max-h-[90vh] flex flex-col text-[#F3F4EF]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#252E27] bg-[#121614]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#45B58A]/12 text-[#45B58A] border border-[#45B58A]/25 flex items-center justify-center shrink-0">
              <ShieldAlert className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-display text-base font-semibold text-[#F3F4EF]">
                Submit Ownership Claim
              </h3>
              <p className="text-xs text-[#9AA49C]">
                Staff &amp; Pickup Desk Verification
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="p-1.5 text-[#9AA49C] hover:text-[#F3F4EF] hover:bg-[#1C231E] rounded-lg transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-6 overflow-y-auto space-y-5">
          {/* Item Preview */}
          <div className="p-4 rounded-xl bg-[#101311] border border-[#252E27] flex flex-col sm:flex-row gap-4">
            <div className="w-20 h-20 rounded-lg border border-[#252E27] shrink-0 bg-[#161B18] overflow-hidden">
              <SafeItemImage
                src={item.imageUrls?.[0] || item.images?.[0]?.previewUrl}
                alt={item.title}
                className="w-full h-full object-cover"
                fallback={<Tag className="w-7 h-7 text-[#45B58A]" />}
              />
            </div>
            <div className="space-y-1.5 min-w-0 flex-1">
              <span className="text-[11px] font-medium text-[#45B58A] block">
                Found Item
              </span>
              <h4 className="text-sm font-semibold text-[#F3F4EF] truncate">
                {item.title}
              </h4>
              <p className="text-xs text-[#9AA49C] line-clamp-2">
                {item.description}
              </p>
              <div className="flex flex-wrap items-center gap-3 text-xs text-[#6D7870] pt-0.5 tabular-nums">
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#45B58A]" />
                  {item.location?.campusZone || item.campusLocation}
                </span>
                <span className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  {new Date(item.dateTime).toLocaleDateString()}
                </span>
              </div>
            </div>
          </div>

          {/* Privacy Notice */}
          <div className="p-3.5 rounded-xl bg-[#101311] border border-[#252E27] text-[#9AA49C] text-xs flex items-start gap-3">
            <Lock className="w-4 h-4 text-[#45B58A] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <span className="font-semibold text-[#F3F4EF]">Confidential Ownership Proof</span>
              <p className="leading-relaxed text-xs">
                Your answers are strictly private and visible only to authorized reviewers. AI matching identifies candidate items, while desk staff confirm final handover.
              </p>
            </div>
          </div>

          {isSuccess ? (
            <div className="py-8 text-center space-y-3">
              <div className="w-12 h-12 rounded-xl bg-[#45B58A]/12 text-[#45B58A] border border-[#45B58A]/30 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h4 className="font-display text-base font-semibold text-[#F3F4EF]">
                Claim Submitted
              </h4>
              <p className="text-xs text-[#9AA49C] max-w-sm mx-auto leading-relaxed">
                Reviewers have received your evidence. You can track approval status and download your pickup slip under <strong className="text-[#F3F4EF]">My Claims</strong>.
              </p>
              <div className="pt-2">
                <button
                  onClick={handleClose}
                  className="px-6 py-2 bg-[#45B58A] hover:bg-[#3CA37C] text-[#0D120F] font-semibold text-xs rounded-lg transition-colors cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="flex items-start gap-2.5 p-3 rounded-lg bg-rose-950/50 border border-rose-500/30 text-rose-300 text-xs">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-[#F3F4EF] flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5 text-[#45B58A]" />
                    Secret Verification Answer
                  </label>
                  <span className="text-[11px] text-[#6D7870]">Required</span>
                </div>
                <p className="text-xs text-[#9AA49C] mb-2">
                  Describe private details only the owner would know (wallpaper, engraving, scratches, interior contents).
                </p>
                <textarea
                  required
                  rows={3}
                  value={secretAnswer}
                  onChange={(e) => setSecretAnswer(e.target.value)}
                  placeholder="e.g., Lockscreen is a golden retriever; small blue sticker on the back..."
                  className="w-full p-3 bg-[#101311] border border-[#252E27] rounded-lg text-xs text-[#F3F4EF] placeholder:text-[#6D7870] focus:outline-none focus:border-[#45B58A] transition-colors"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-[#F3F4EF] flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-[#45B58A]" />
                    Proof &amp; Ownership Evidence
                  </label>
                  <span className="text-[11px] text-[#6D7870]">Required</span>
                </div>
                <p className="text-xs text-[#9AA49C] mb-2">
                  Include serial numbers, purchase receipts, or photos you can show at pickup.
                </p>
                <textarea
                  required
                  rows={3}
                  value={proofDetails}
                  onChange={(e) => setProofDetails(e.target.value)}
                  placeholder="e.g., Serial #C02D1234MD6R; purchase receipt from Al-Hamra..."
                  className="w-full p-3 bg-[#101311] border border-[#252E27] rounded-lg text-xs text-[#F3F4EF] placeholder:text-[#6D7870] focus:outline-none focus:border-[#45B58A] transition-colors"
                />
              </div>

              <div className="px-3.5 py-2.5 bg-[#101311] rounded-lg border border-[#252E27] text-xs text-[#9AA49C] flex items-center justify-between gap-2">
                <div className="min-w-0 truncate">
                  <span className="text-[#6D7870] mr-1.5">Claimant:</span>
                  <strong className="text-[#F3F4EF]">{user?.name}</strong>{" "}
                  <span className="text-[#6D7870]">({user?.email})</span>
                </div>
                <span className="text-[11px] text-[#45B58A] font-medium shrink-0">Verified</span>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-4 py-2 border border-[#252E27] bg-[#101311] hover:border-[#38473C] text-[#9AA49C] hover:text-[#F3F4EF] font-medium text-xs rounded-lg transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-[#45B58A] hover:bg-[#3CA37C] text-[#0D120F] font-semibold text-xs rounded-lg transition-colors flex items-center gap-2 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                >
                  {isSubmitting ? (
                    <>
                      <span className="w-3.5 h-3.5 border-2 border-[#0D120F]/30 border-t-[#0D120F] rounded-full animate-spin" />
                      <span>Submitting...</span>
                    </>
                  ) : (
                    "Submit Claim"
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
