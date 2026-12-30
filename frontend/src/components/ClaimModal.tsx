"use client";

import React, { useState, useEffect } from "react";
import {
  X,
  Lock,
  CheckCircle2,
  AlertCircle,
  Calendar,
  MapPin,
  Tag,
  LogIn,
} from "lucide-react";
import { StoredItemReport, formatSylhetLocation } from "../types/item";
import { submitClaim, resolveImageUrl } from "../services/api";
import { useAuth } from "../context/AuthContext";
import SafeItemImage from "./SafeItemImage";
import AuthModal from "./AuthModal";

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
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const [prevUserId, setPrevUserId] = useState<string | null>(user?._id || null);
  const currentUserId = user?._id || null;
  if (currentUserId !== prevUserId) {
    setPrevUserId(currentUserId);
    setSecretAnswer("");
    setProofDetails("");
    setError(null);
    setIsSuccess(false);
  }

  const handleClose = () => {
    setSecretAnswer("");
    setProofDetails("");
    setError(null);
    setIsSuccess(false);
    setAuthModalOpen(false);
    onClose();
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  if (!isOpen || !item) return null;

  const rawUrl =
    (item.imageUrls && item.imageUrls.length > 0 && item.imageUrls[0]) || null;
  const imageUrl = resolveImageUrl(rawUrl);
  const locationLabel = formatSylhetLocation(
    item.location?.campusZone || item.campusLocation
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      setAuthModalOpen(true);
      return;
    }

    if (secretAnswer.trim().length < 3) {
      setError("Please describe at least one identifying detail (3+ characters).");
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      await submitClaim(
        {
          itemId: item._id || item.id,
          secretVerificationAnswer: secretAnswer.trim(),
          proofDetails: proofDetails.trim() || undefined,
        },
        token
      );

      setIsSuccess(true);
      if (onClaimSubmitted) {
        onClaimSubmitted();
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to submit claim.";
      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      onClick={handleClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1E2420]/40 backdrop-blur-xs modal-backdrop-in overflow-y-auto"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Verify Ownership"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-lg bg-[#FAF8F4] rounded-2xl border border-[#DDD7CB] shadow-xl overflow-hidden max-h-[90vh] flex flex-col text-[#1E2420] modal-panel-in"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#DDD7CB]">
          <div>
            <h3 className="font-headline text-[22px] font-semibold text-[#1E2420]">
              Verify Ownership
            </h3>
            <p className="text-[12px] text-[#3F4742] mt-0.5">
              Quick private ownership check before handover
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close modal"
            className="w-8 h-8 rounded-full border border-[#DDD7CB] text-[#3F4742] hover:text-[#1E2420] hover:bg-[#ECE8DE] flex items-center justify-center transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-4">
          {/* Compact Item Summary */}
          <div className="p-3.5 rounded-xl bg-[#F3F0EA] border border-[#DDD7CB] flex items-center gap-3.5">
            <SafeItemImage
              src={imageUrl}
              alt={item.title}
              containerClassName="w-16 h-16 rounded-lg border border-[#DDD7CB] shrink-0 bg-[#FAF8F4]"
              className="w-full h-full object-cover"
              fallback={<Tag className="w-5 h-5 text-[#245B45]" />}
            />
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#E2F0E4] text-[#0B2B1D]">
                  Found
                </span>
                <span className="text-[12px] text-[#3F4742] flex items-center gap-1 tabular-nums">
                  <Calendar className="w-3 h-3" />
                  {new Date(item.dateTime).toLocaleDateString()}
                </span>
              </div>
              <h4 className="font-headline text-[16px] font-semibold text-[#1E2420] truncate">
                {item.title}
              </h4>
              <p className="text-[12px] text-[#3F4742] flex items-center gap-1 truncate">
                <MapPin className="w-3.5 h-3.5 text-[#245B45] shrink-0" />
                <span className="truncate">{locationLabel}</span>
              </p>
            </div>
          </div>

          {!token ? (
            <div className="py-6 text-center space-y-3 bg-[#F3F0EA] rounded-xl border border-[#DDD7CB] px-4">
              <div className="w-10 h-10 rounded-full bg-[#E2F0E4] text-[#245B45] flex items-center justify-center mx-auto">
                <LogIn className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h4 className="text-[15px] font-semibold text-[#1E2420]">
                  Sign in to submit your claim
                </h4>
                <p className="text-[13px] text-[#3F4742] max-w-xs mx-auto">
                  You only need to verify one private detail about your item once signed in.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="px-5 py-2 bg-[#245B45] hover:bg-[#1E2420] text-[#F5F2EB] font-medium text-[13px] rounded-lg transition cursor-pointer"
              >
                Sign In to Continue
              </button>
            </div>
          ) : isSuccess ? (
            <div className="py-6 text-center space-y-3 animate-scale-in">
              <div className="w-11 h-11 rounded-full bg-[#E2F0E4] text-[#245B45] flex items-center justify-center mx-auto animate-success-pop">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h4 className="font-headline text-[20px] font-semibold text-[#1E2420]">
                Claim submitted
              </h4>
              <p className="text-[13px] text-[#3F4742] max-w-sm mx-auto leading-relaxed">
                We&apos;ll notify you once approved. Track your status anytime in{" "}
                <strong className="text-[#1E2420]">My Claims</strong>.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-6 py-2 bg-[#245B45] hover:bg-[#1E2420] text-[#F5F2EB] font-medium text-[13px] rounded-lg transition cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="flex items-start gap-2.5 p-3 rounded-xl bg-[#FCE2DF]/60 border border-[#BA1A1A]/30 text-[#520808] text-[13px]">
                  <AlertCircle className="w-4 h-4 text-[#BA1A1A] shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[13px] font-medium text-[#1E2420]">
                    Secret verification detail
                  </label>
                  <span className="text-[11px] font-medium text-[#245B45]">Required</span>
                </div>
                <p className="text-[12px] text-[#3F4742] mb-2">
                  Provide a private detail only the owner would know (contents, engraving, or wallpaper).
                </p>
                <textarea
                  required
                  rows={3}
                  value={secretAnswer}
                  onChange={(e) => setSecretAnswer(e.target.value)}
                  placeholder="Describe a unique mark, serial number, or internal item..."
                  className="w-full p-3 bg-[#F3F0EA] border border-[#DDD7CB] rounded-lg text-[14px] text-[#1E2420] placeholder:text-[#545D57] focus:outline-none focus:border-[#245B45] focus:ring-2 focus:ring-[#245B45]/15 transition-all"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[13px] font-medium text-[#1E2420]">
                    Receipt, serial no., or extra note
                  </label>
                  <span className="text-[11px] text-[#545D57]">Optional</span>
                </div>
                <input
                  type="text"
                  value={proofDetails}
                  onChange={(e) => setProofDetails(e.target.value)}
                  placeholder="e.g. Bought from Al-Hamra last month, or serial #..."
                  className="w-full px-3.5 py-2.5 bg-[#F3F0EA] border border-[#DDD7CB] rounded-lg text-[13px] text-[#1E2420] placeholder:text-[#545D57] focus:outline-none focus:border-[#245B45] focus:ring-2 focus:ring-[#245B45]/15 transition-all"
                />
              </div>

              <div className="flex items-center gap-2 text-[12px] text-[#3F4742] pt-0.5">
                <Lock className="w-3.5 h-3.5 text-[#245B45] shrink-0" />
                <span>
                  Kept private during review
                  {user?.name ? ` · Claiming as ${user.name}` : ""}
                </span>
              </div>

              <div className="pt-3 flex items-center justify-end gap-2 border-t border-[#DDD7CB]">
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-4 py-2 border border-[#DDD7CB] hover:bg-[#ECE8DE] text-[#1E2420] font-medium text-[13px] rounded-lg transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-[#245B45] hover:bg-[#1E2420] text-[#F5F2EB] font-medium text-[13px] rounded-lg transition flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <span className="w-3.5 h-3.5 border-2 border-[#F5F2EB]/30 border-t-[#F5F2EB] rounded-full animate-spin" />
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

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        defaultTab="login"
      />
    </div>
  );
}
