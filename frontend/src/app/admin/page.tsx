"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Lock,
  KeyRound,
  User,
  MapPin,
  Calendar,
  RefreshCw,
  Search,
  AlertTriangle,
  Check,
  X,
  Sparkles,
  ChevronDown,
  ChevronUp,
  QrCode,
  MessageSquare,
  Tag,
} from "lucide-react";
import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import AuthModal from "../../components/AuthModal";
import QrCodeModal from "../../components/QrCodeModal";
import AnonymousChatModal from "../../components/AnonymousChatModal";
import SafeItemImage from "../../components/SafeItemImage";
import { useAuth } from "../../context/AuthContext";
import {
  fetchAdminClaims,
  updateClaimStatus,
  fetchClaimAiExplanation,
  resolveImageUrl,
  ClaimAiExplanationResponse,
} from "../../services/api";
import {
  Claim,
  StoredItemReport,
  UserProfile,
  formatSylhetLocation,
  formatItemCategory,
  formatMatchExplanation,
} from "../../types/item";

export default function AdminDashboardPage() {
  const { user, token, isLoading: authLoading } = useAuth();
  const [claims, setClaims] = useState<Claim[]>([]);
  const [isFetchingClaims, setIsFetchingClaims] = useState(false);
  const isLoading = authLoading || isFetchingClaims;
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<
    "all" | "pending" | "approved" | "rejected"
  >("pending");
  const [searchQuery, setSearchQuery] = useState("");

  const [selectedClaim, setSelectedClaim] = useState<Claim | null>(null);
  const [actionType, setActionType] = useState<"approve" | "reject" | null>(null);
  const [actionNotes, setActionNotes] = useState("");
  const [isSubmittingAction, setIsSubmittingAction] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [qrModalItem, setQrModalItem] = useState<StoredItemReport | null>(null);
  const [chatModalClaim, setChatModalClaim] = useState<{
    id: string;
    title: string;
  } | null>(null);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const [aiExplanations, setAiExplanations] = useState<{
    [claimId: string]: ClaimAiExplanationResponse | null;
  }>({});
  const [loadingAi, setLoadingAi] = useState<{ [claimId: string]: boolean }>({});
  const [expandedAi, setExpandedAi] = useState<{ [claimId: string]: boolean }>({});

  const toggleAiExplanation = async (claimId: string) => {
    if (expandedAi[claimId]) {
      setExpandedAi((prev) => ({ ...prev, [claimId]: false }));
      return;
    }
    setExpandedAi((prev) => ({ ...prev, [claimId]: true }));
    if (aiExplanations[claimId] || !token) return;

    setLoadingAi((prev) => ({ ...prev, [claimId]: true }));
    try {
      const data = await fetchClaimAiExplanation(claimId, token);
      setAiExplanations((prev) => ({ ...prev, [claimId]: data }));
    } catch (err: unknown) {
      console.warn("Match explanation fetch fallback:", err);
    } finally {
      setLoadingAi((prev) => ({ ...prev, [claimId]: false }));
    }
  };

  const loadClaims = useCallback(async (signal?: AbortSignal) => {
    if (!token || user?.role !== "admin") return;

    setIsFetchingClaims(true);
    setError(null);
    try {
      const result = await fetchAdminClaims(token, undefined, signal);
      if (signal?.aborted) return;
      setClaims(result.data || []);
    } catch (err: unknown) {
      if (signal?.aborted || (err instanceof DOMException && err.name === "AbortError")) return;
      const message =
        err instanceof Error ? err.message : "Failed to load claims.";
      setError(message);
    } finally {
      if (!signal?.aborted) {
        setIsFetchingClaims(false);
      }
    }
  }, [token, user]);

  useEffect(() => {
    if (authLoading) return;

    setClaims([]);
    setAiExplanations({});
    setExpandedAi({});
    setSelectedClaim(null);
    setActionType(null);
    setActionNotes("");
    setChatModalClaim(null);
    setQrModalItem(null);
    setSuccessBanner(null);
    setError(null);
    setSearchQuery("");

    if (!user || !token || user.role !== "admin") {
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => {
      void loadClaims(controller.signal);
    }, 0);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [authLoading, token, user, user?._id, user?.role, loadClaims]);

  const getLocationName = (locId: string) => {
    return formatSylhetLocation(locId);
  };

  const formatDate = (dateStr?: string | null) => {
    if (!dateStr) return "N/A";
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return dateStr;
    }
  };

  const openActionModal = (claim: Claim, type: "approve" | "reject") => {
    setSelectedClaim(claim);
    setActionType(type);
    setActionNotes(
      type === "approve"
        ? "Ownership verified. Ready for pickup at the Sylhet collection point."
        : "Provided details did not match the item record."
    );
    setActionError(null);
  };

  const closeActionModal = () => {
    setSelectedClaim(null);
    setActionType(null);
    setActionNotes("");
    setActionError(null);
  };

  const handleConfirmAction = async () => {
    if (!selectedClaim || !actionType || !token) return;

    setIsSubmittingAction(true);
    setActionError(null);

    const claimId =
      selectedClaim._id || (selectedClaim as unknown as { id: string }).id;

    try {
      await updateClaimStatus(
        claimId,
        actionType === "approve" ? "approved" : "rejected",
        actionNotes.trim(),
        token
      );

      setSuccessBanner(
        actionType === "approve"
          ? `Claim #${claimId.slice(-6).toUpperCase()} approved. Item marked as claimed.`
          : `Claim #${claimId.slice(-6).toUpperCase()} rejected.`
      );

      setTimeout(() => setSuccessBanner(null), 5000);

      closeActionModal();
      loadClaims();
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to update claim status.";
      setActionError(message);
    } finally {
      setIsSubmittingAction(false);
    }
  };

  const filteredClaims = claims.filter((c) => {
    if (statusFilter !== "all" && c.status !== statusFilter) return false;
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    const claimant = typeof c.claimantId === "object" ? c.claimantId : null;
    const item =
      typeof c.itemId === "object" ? (c.itemId as StoredItemReport) : null;

    const claimantName = claimant?.name?.toLowerCase() || "";
    const claimantEmail = claimant?.email?.toLowerCase() || "";
    const claimantIdNum = claimant?.studentId?.toLowerCase() || "";
    const itemTitle = item?.title?.toLowerCase() || "";
    const claimNotes = c.proofDetails?.toLowerCase() || "";

    return (
      claimantName.includes(query) ||
      claimantEmail.includes(query) ||
      claimantIdNum.includes(query) ||
      itemTitle.includes(query) ||
      claimNotes.includes(query)
    );
  });

  const pendingCount = claims.filter((c) => c.status === "pending").length;
  const approvedCount = claims.filter((c) => c.status === "approved").length;
  const rejectedCount = claims.filter((c) => c.status === "rejected").length;

  return (
    <div className="min-h-screen flex flex-col bg-[#F3F0EA] text-[#1E2420]">
      <Navbar onOpenAuth={() => setAuthModalOpen(true)} />

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 lg:px-12 py-8 lg:py-12 page-enter flex flex-col gap-8">
        {/* Header */}
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#DDD7CB]">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-display text-[28px] leading-[34px] lg:text-[40px] lg:leading-[48px] font-semibold tracking-[-0.4px] text-[#1E2420]">
                Claim <span className="italic text-[#245B45]">Reviews</span>
              </h1>
              <span className="px-3 py-1 rounded-full bg-[#E2F0E4] text-[#0B2B1D] font-label text-[12px] font-medium">
                Sylhet Admin
              </span>
            </div>
            <p className="font-body text-[14px] leading-[22px] text-[#3F4742] mt-1">
              Verify ownership answers, inspect AI match scores, and approve item handovers.
            </p>
          </div>

          {user?.role === "admin" && (
            <button
              type="button"
              onClick={() => void loadClaims()}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#FAF8F4] border border-[#DDD7CB] font-label text-[13px] font-medium text-[#245B45] hover:bg-[#ECE8DE] self-start sm:self-auto disabled:opacity-50 cursor-pointer transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
              <span>Refresh</span>
            </button>
          )}
        </header>

        {/* 4 Overview Stat Cards */}
        {user?.role === "admin" && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                id: "all" as const,
                label: "Total Claims",
                count: claims.length,
                accent: "text-[#1E2420]",
                dot: "bg-[#545D57]",
              },
              {
                id: "pending" as const,
                label: "Pending",
                count: pendingCount,
                accent: "text-[#996B1D]",
                dot: "bg-[#996B1D]",
              },
              {
                id: "approved" as const,
                label: "Approved",
                count: approvedCount,
                accent: "text-[#245B45]",
                dot: "bg-[#245B45]",
              },
              {
                id: "rejected" as const,
                label: "Rejected",
                count: rejectedCount,
                accent: "text-[#BA1A1A]",
                dot: "bg-[#BA1A1A]",
              },
            ].map((kpi) => {
              const isSelected = statusFilter === kpi.id;
              return (
                <button
                  key={kpi.id}
                  type="button"
                  onClick={() => setStatusFilter(kpi.id)}
                  className={`editorial-card text-left rounded-2xl p-5 flex flex-col gap-1 cursor-pointer transition-all ${
                    isSelected ? "ring-2 ring-[#245B45]/40 border-[#245B45]" : ""
                  }`}
                >
                  <span className="font-label text-[12px] uppercase tracking-wider text-[#3F4742] flex items-center justify-between">
                    {kpi.label}
                    <span className={`w-2 h-2 rounded-full ${kpi.dot}`} />
                  </span>
                  <span className={`font-headline text-[32px] leading-[40px] font-semibold tabular-nums ${kpi.accent}`}>
                    {kpi.count}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Success Banner */}
        {successBanner && (
          <div className="p-3.5 rounded-xl bg-[#E2F0E4] border border-[#245B45]/30 text-[#0B2B1D] text-[13px] font-medium flex items-center justify-between animate-slide-down">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#245B45] shrink-0" />
              <span>{successBanner}</span>
            </div>
            <button
              type="button"
              onClick={() => setSuccessBanner(null)}
              className="p-1 text-[#3F4742] hover:text-[#1E2420] rounded cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Auth Gate */}
        {authLoading ? (
          <div className="rounded-2xl bg-[#FAF8F4] border border-[#DDD7CB] p-12 text-center space-y-3 shadow-xs">
            <RefreshCw className="w-6 h-6 animate-spin text-[#245B45] mx-auto" />
            <p className="text-[13px] font-medium text-[#3F4742]">
              Checking session...
            </p>
          </div>
        ) : !user ? (
          <div className="rounded-2xl bg-[#FAF8F4] border border-[#DDD7CB] p-10 text-center max-w-md mx-auto space-y-4 shadow-xs">
            <div className="w-11 h-11 bg-[#E2F0E4] text-[#245B45] rounded-xl flex items-center justify-center mx-auto">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h2 className="font-headline text-[22px] font-semibold text-[#1E2420]">
                Admin sign in required
              </h2>
              <p className="font-body text-[13px] text-[#3F4742]">
                Sign in with an administrator account to review ownership claims and approve item handovers.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#245B45] hover:bg-[#1E2420] text-[#F5F2EB] font-label text-[13px] font-medium transition cursor-pointer"
            >
              <span>Sign In</span>
            </button>
          </div>
        ) : user.role !== "admin" ? (
          <div className="rounded-2xl bg-[#FAF8F4] border border-[#BA1A1A]/30 p-10 text-center max-w-md mx-auto space-y-4 shadow-xs">
            <div className="w-11 h-11 bg-[#FCE2DF] text-[#BA1A1A] rounded-xl flex items-center justify-center mx-auto">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h2 className="font-headline text-[22px] font-semibold text-[#1E2420]">
                Admin access only
              </h2>
              <p className="font-body text-[13px] text-[#3F4742]">
                Signed in as <strong className="text-[#1E2420]">{user.email}</strong> (member). Only admins can review claims.
              </p>
            </div>
            <Link
              href="/"
              className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-[#ECE8DE] border border-[#DDD7CB] hover:bg-[#DDD7CB] text-[13px] font-medium text-[#1E2420] transition"
            >
              Back to Home
            </Link>
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            {/* Filter Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-2xl bg-[#ECE8DE] border border-[#DDD7CB]">
              <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#F3F0EA] border border-[#DDD7CB] overflow-x-auto">
                {(["all", "pending", "approved", "rejected"] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setStatusFilter(tab)}
                    className={`px-3.5 py-1.5 rounded-md font-label text-[13px] font-medium capitalize flex items-center gap-1.5 shrink-0 cursor-pointer transition ${
                      statusFilter === tab
                        ? "bg-[#FAF8F4] text-[#1E2420] shadow-xs"
                        : "text-[#3F4742] hover:text-[#1E2420]"
                    }`}
                  >
                    <span>{tab}</span>
                    {tab === "pending" && pendingCount > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full text-[11px] font-medium bg-[#E2F0E4] text-[#0B2B1D] tabular-nums">
                        {pendingCount}
                      </span>
                    )}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-[#3F4742] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  placeholder="Search claimant, email, or item..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#DDD7CB] text-[13px] bg-[#FAF8F4] text-[#1E2420] placeholder:text-[#545D57] focus:outline-none focus:border-[#245B45] focus:ring-2 focus:ring-[#245B45]/15 transition"
                />
              </div>
            </div>

            {error && (
              <div className="p-3.5 rounded-xl bg-[#FCE2DF]/60 border border-[#BA1A1A]/30 text-[#520808] text-[13px] flex items-center gap-2.5">
                <AlertCircle className="w-4 h-4 text-[#BA1A1A] shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Claims List */}
            {isLoading ? (
              <div className="rounded-2xl bg-[#FAF8F4] border border-[#DDD7CB] p-12 text-center space-y-2.5 shadow-xs">
                <RefreshCw className="w-6 h-6 animate-spin text-[#245B45] mx-auto" />
                <p className="text-[13px] text-[#3F4742]">Loading claims...</p>
              </div>
            ) : filteredClaims.length === 0 ? (
              <div className="rounded-2xl bg-[#FAF8F4] border border-[#DDD7CB] p-12 text-center space-y-2 shadow-xs">
                <CheckCircle2 className="w-8 h-8 text-[#245B45] mx-auto" />
                <h3 className="font-headline text-[20px] font-semibold text-[#1E2420]">
                  No {statusFilter === "all" ? "" : statusFilter} claims
                </h3>
                <p className="font-body text-[13px] text-[#3F4742]">
                  {statusFilter === "pending"
                    ? "All incoming ownership claims have been reviewed."
                    : "Try switching tabs or clearing your search filter."}
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-6">
                {filteredClaims.map((claim) => {
                  const claimId =
                    claim._id || (claim as unknown as { id: string }).id;
                  const item =
                    typeof claim.itemId === "object" && claim.itemId
                      ? (claim.itemId as StoredItemReport)
                      : null;
                  const claimant =
                    typeof claim.claimantId === "object" && claim.claimantId
                      ? (claim.claimantId as UserProfile)
                      : null;

                  const rawUrl =
                    (item?.imageUrls &&
                      item.imageUrls.length > 0 &&
                      item.imageUrls[0]) ||
                    (item?.images &&
                      item.images.length > 0 &&
                      item.images[0].previewUrl) ||
                    null;
                  const imageUrl = resolveImageUrl(rawUrl);

                  const isApproved = claim.status === "approved";
                  const isRejected = claim.status === "rejected";

                  return (
                    <article
                      key={claimId}
                      className="editorial-card rounded-2xl p-6 flex flex-col gap-4"
                    >
                      {/* Top Strip */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-center gap-4 min-w-0">
                          <div className="w-14 h-14 rounded-xl overflow-hidden bg-[#ECE8DE] border border-[#DDD7CB] shrink-0">
                            <SafeItemImage
                              src={imageUrl}
                              alt={item?.title || "Claimed item"}
                              containerClassName="w-full h-full"
                              className="w-full h-full object-cover"
                              fallback={
                                <div className="w-full h-full flex items-center justify-center">
                                  <Tag className="w-4 h-4 text-[#245B45]" />
                                </div>
                              }
                            />
                          </div>

                          <div className="min-w-0 flex flex-col gap-0.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-label text-[11px] font-medium uppercase ${
                                  isApproved
                                    ? "bg-[#E2F0E4] text-[#0B2B1D]"
                                    : isRejected
                                    ? "bg-[#FCE2DF] text-[#520808]"
                                    : "bg-[#F9EBD2] text-[#3B2804]"
                                }`}
                              >
                                {isApproved ? (
                                  <CheckCircle2 className="w-3 h-3" />
                                ) : isRejected ? (
                                  <XCircle className="w-3 h-3" />
                                ) : (
                                  <Clock className="w-3 h-3" />
                                )}
                                {claim.status}
                              </span>
                              <span className="font-label text-[12px] text-[#3F4742] tabular-nums">
                                #{claimId.slice(-6).toUpperCase()} · {formatDate(claim.createdAt)}
                              </span>
                            </div>

                            <h2 className="font-headline text-[22px] leading-[28px] font-semibold text-[#1E2420] truncate">
                              {item?.title || `Item #${String(claim.itemId)}`}
                            </h2>

                            {item && (
                              <div className="flex flex-wrap items-center gap-3 text-[12px] text-[#3F4742]">
                                <span className="inline-flex items-center gap-1">
                                  <MapPin className="w-3.5 h-3.5 text-[#245B45]" />
                                  {getLocationName(
                                    item.location?.campusZone || item.campusLocation
                                  )}
                                </span>
                                <span className="inline-flex items-center gap-1">
                                  <Calendar className="w-3.5 h-3.5 text-[#545D57]" />
                                  {formatDate(item.dateTime)}
                                </span>
                                <span>{formatItemCategory(item.category)}</span>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Utility Actions */}
                        <div className="flex items-center gap-2 shrink-0 self-start sm:self-center">
                          {item && (
                            <button
                              type="button"
                              onClick={() => setQrModalItem(item)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DDD7CB] bg-[#F3F0EA] font-label text-[12px] font-medium text-[#1E2420] hover:bg-[#ECE8DE] transition cursor-pointer"
                            >
                              <QrCode className="w-3.5 h-3.5 text-[#245B45]" />
                              <span>QR Tag</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() =>
                              setChatModalClaim({
                                id: claimId,
                                title:
                                  item?.title ||
                                  `Claim #${claimId.slice(-6).toUpperCase()}`,
                              })
                            }
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DDD7CB] bg-[#F3F0EA] font-label text-[12px] font-medium text-[#245B45] hover:bg-[#ECE8DE] transition cursor-pointer"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            <span>Chat</span>
                          </button>
                        </div>
                      </div>

                      {/* Claimant Metadata Strip */}
                      <div className="px-4 py-2.5 rounded-lg bg-[#F3F0EA] border border-[#DDD7CB] flex flex-wrap items-center gap-4 font-body text-[12px] text-[#3F4742]">
                        <span className="inline-flex items-center gap-1.5 font-label font-medium text-[#1E2420]">
                          <User className="w-3.5 h-3.5 text-[#245B45]" />
                          {claimant?.name || `User #${String(claim.claimantId)}`}
                        </span>
                        {claimant?.email && <span>{claimant.email}</span>}
                        {claimant?.phone && <span className="tabular-nums">{claimant.phone}</span>}
                        {claimant?.studentId && (
                          <span className="tabular-nums">ID: {claimant.studentId}</span>
                        )}
                      </div>

                      {/* Secret Detail vs Claimant Answer */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="p-4 rounded-xl bg-[#E2F0E4]/35 border border-[#245B45]/25 flex flex-col gap-1">
                          <span className="font-label text-[11px] uppercase tracking-wider text-[#245B45] font-medium flex items-center gap-1.5">
                            <Lock className="w-3 h-3" />
                            Report Secret Detail
                          </span>
                          <p className="font-body text-[14px] text-[#1E2420] leading-relaxed">
                            {item?.secretVerificationDetail || (
                              <span className="italic text-[#545D57]">
                                No secret detail recorded on report.
                              </span>
                            )}
                          </p>
                        </div>

                        <div className="p-4 rounded-xl bg-[#F3F0EA] border border-[#DDD7CB] flex flex-col gap-1">
                          <span className="font-label text-[11px] uppercase tracking-wider text-[#3F4742] font-medium flex items-center gap-1.5">
                            <KeyRound className="w-3 h-3 text-[#245B45]" />
                            Claimant Answer
                          </span>
                          <p className="font-body text-[14px] text-[#1E2420] leading-relaxed">
                            {claim.secretVerificationAnswer}
                          </p>
                        </div>
                      </div>

                      {claim.proofDetails && (
                        <div className="p-4 rounded-xl bg-[#F3F0EA] border border-[#DDD7CB] flex flex-col gap-1">
                          <span className="font-label text-[11px] uppercase tracking-wider text-[#3F4742] font-medium">
                            Additional Proof
                          </span>
                          <p className="font-body text-[13px] text-[#1E2420] leading-relaxed whitespace-pre-wrap">
                            {claim.proofDetails}
                          </p>
                        </div>
                      )}

                      {/* Explainable AI Match Breakdown */}
                      <div className="p-4 rounded-xl bg-[#F3F0EA] border border-[#DDD7CB] flex flex-col gap-3">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <Sparkles className="w-4 h-4 text-[#245B45]" />
                            <span className="font-title text-[13px] font-semibold text-[#1E2420]">
                              Explainable AI Match Breakdown
                            </span>
                            {aiExplanations[claimId] && (
                              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#E2F0E4] text-[#0B2B1D] tabular-nums">
                                {aiExplanations[claimId]!.matchScore}% Confidence
                              </span>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => toggleAiExplanation(claimId)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-label text-[12px] font-medium text-[#245B45] hover:bg-[#FAF8F4] transition cursor-pointer"
                          >
                            {loadingAi[claimId] ? (
                              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                            ) : expandedAi[claimId] ? (
                              <>
                                <span>Hide</span>
                                <ChevronUp className="w-3.5 h-3.5" />
                              </>
                            ) : (
                              <>
                                <span>View Score</span>
                                <ChevronDown className="w-3.5 h-3.5" />
                              </>
                            )}
                          </button>
                        </div>

                        {expandedAi[claimId] && (
                          <div className="pt-3 border-t border-[#DDD7CB] space-y-3 animate-slide-down">
                            {loadingAi[claimId] ? (
                              <div className="py-3 text-center text-[12px] text-[#3F4742] flex items-center justify-center gap-2">
                                <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#245B45]" />
                                <span>Loading match factors...</span>
                              </div>
                            ) : aiExplanations[claimId] ? (
                              (() => {
                                const ai = aiExplanations[claimId]!;
                                return (
                                  <div className="space-y-3">
                                    <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
                                      <span className="font-semibold text-[#1E2420]">
                                        Overall Score:{" "}
                                        <span className="text-[#245B45] tabular-nums">
                                          {ai.matchScore}%
                                        </span>
                                      </span>
                                      <span className="text-[#3F4742]">
                                        {formatMatchExplanation(ai.explanation)}
                                      </span>
                                    </div>

                                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                                      {[
                                        { label: "Photo", key: "visual", score: ai.subScores?.visual ?? null },
                                        { label: "Description", key: "textual", score: ai.subScores?.textual ?? null },
                                        { label: "Location", key: "location", score: ai.subScores?.location ?? null },
                                        { label: "Time", key: "time", score: ai.subScores?.time ?? null },
                                        { label: "Attributes", key: "attribute", score: ai.subScores?.attribute ?? null },
                                      ].map((f) => (
                                        <div
                                          key={f.key}
                                          className="p-2.5 rounded-lg bg-[#FAF8F4] border border-[#DDD7CB] space-y-1.5"
                                        >
                                          <div className="flex items-center justify-between text-[11px]">
                                            <span className="text-[#3F4742]">{f.label}</span>
                                            <span className="text-[#245B45] font-semibold tabular-nums">
                                              {f.score !== null ? `${f.score}%` : "N/A"}
                                            </span>
                                          </div>
                                          <div className="w-full bg-[#DDD7CB] h-1.5 rounded-full overflow-hidden">
                                            <div
                                              className="h-full bg-[#245B45] rounded-full transition-all"
                                              style={{ width: `${f.score || 0}%` }}
                                            />
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                );
                              })()
                            ) : (
                              <p className="text-[12px] text-[#3F4742] py-2 text-center">
                                Detailed match score unavailable for this claim.
                              </p>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Actions Footer */}
                      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#DDD7CB]">
                        {claim.status === "pending" ? (
                          <>
                            <span className="font-body text-[12px] text-[#3F4742]">
                              Pending staff review
                            </span>
                            <div className="flex items-center gap-2 ml-auto">
                              <button
                                type="button"
                                onClick={() => openActionModal(claim, "reject")}
                                className="px-4 py-2 rounded-lg border border-[#BA1A1A]/40 text-[#BA1A1A] font-label text-[13px] font-medium hover:bg-[#FCE2DF]/40 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                                <span>Reject</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => openActionModal(claim, "approve")}
                                className="px-5 py-2 rounded-lg bg-[#245B45] text-[#F5F2EB] font-label text-[13px] font-medium hover:bg-[#1E2420] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Approve Claim</span>
                              </button>
                            </div>
                          </>
                        ) : (
                          <>
                            <div className="text-[13px] flex items-center gap-2">
                              {isApproved ? (
                                <CheckCircle2 className="w-4 h-4 text-[#245B45] shrink-0" />
                              ) : (
                                <XCircle className="w-4 h-4 text-[#BA1A1A] shrink-0" />
                              )}
                              <span
                                className={
                                  isApproved
                                    ? "font-medium text-[#245B45]"
                                    : "font-medium text-[#BA1A1A]"
                                }
                              >
                                {isApproved ? "Approved" : "Rejected"}
                              </span>
                              {claim.reviewNotes && (
                                <span className="text-[#3F4742] truncate max-w-md">
                                  · &ldquo;{claim.reviewNotes}&rdquo;
                                </span>
                              )}
                            </div>
                            <span className="text-[12px] text-[#545D57] tabular-nums">
                              {formatDate(claim.reviewedAt)}
                            </span>
                          </>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        <QrCodeModal
          isOpen={Boolean(qrModalItem)}
          onClose={() => setQrModalItem(null)}
          item={qrModalItem}
        />

        {chatModalClaim && token && (
          <AnonymousChatModal
            isOpen={Boolean(chatModalClaim)}
            onClose={() => setChatModalClaim(null)}
            claimId={chatModalClaim.id}
            itemTitle={chatModalClaim.title}
            token={token}
            currentUserRole="admin"
          />
        )}
      </main>

      {/* Review Decision Modal */}
      {selectedClaim && actionType && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1E2420]/40 backdrop-blur-xs modal-backdrop-in">
          <div className="bg-[#FAF8F4] rounded-2xl max-w-md w-full p-6 shadow-xl border border-[#DDD7CB] space-y-4 text-[#1E2420] modal-panel-in">
            <div className="flex items-center justify-between pb-3 border-b border-[#DDD7CB]">
              <div className="flex items-center gap-2.5">
                {actionType === "approve" ? (
                  <div className="p-1.5 bg-[#E2F0E4] text-[#245B45] rounded-lg">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                ) : (
                  <div className="p-1.5 bg-[#FCE2DF] text-[#BA1A1A] rounded-lg">
                    <AlertTriangle className="w-4 h-4" />
                  </div>
                )}
                <h3 className="font-headline text-[20px] font-semibold text-[#1E2420]">
                  {actionType === "approve" ? "Approve Claim" : "Reject Claim"}
                </h3>
              </div>
              <button
                type="button"
                onClick={closeActionModal}
                aria-label="Close modal"
                className="w-8 h-8 rounded-full border border-[#DDD7CB] text-[#3F4742] hover:text-[#1E2420] hover:bg-[#ECE8DE] flex items-center justify-center transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {actionError && (
              <div className="p-3 bg-[#FCE2DF]/60 border border-[#BA1A1A]/30 text-[#520808] rounded-xl text-[12px] flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-[#BA1A1A] shrink-0" />
                <span>{actionError}</span>
              </div>
            )}

            <p className="text-[13px] text-[#3F4742] leading-relaxed">
              {actionType === "approve"
                ? "Approving marks this item as claimed and notifies the user with your pickup note."
                : "Rejecting leaves the item open so other claimants can submit a claim."}
            </p>

            <div className="space-y-1.5">
              <label className="block text-[13px] font-medium text-[#1E2420]">
                Note for Claimant <span className="text-[#245B45]">*</span>
              </label>
              <textarea
                rows={3}
                value={actionNotes}
                onChange={(e) => setActionNotes(e.target.value)}
                placeholder="Add pickup instructions or reason..."
                className="w-full px-3 py-2 rounded-lg border border-[#DDD7CB] bg-[#F3F0EA] text-[13px] text-[#1E2420] placeholder:text-[#545D57] focus:outline-none focus:border-[#245B45] focus:ring-2 focus:ring-[#245B45]/15 leading-relaxed"
              />
            </div>

            <div className="pt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={closeActionModal}
                disabled={isSubmittingAction}
                className="px-4 py-2 rounded-lg border border-[#DDD7CB] text-[13px] font-medium text-[#1E2420] hover:bg-[#ECE8DE] disabled:opacity-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmAction}
                disabled={isSubmittingAction || !actionNotes.trim()}
                className={`px-5 py-2 rounded-lg text-[13px] font-medium flex items-center gap-1.5 disabled:opacity-50 cursor-pointer transition ${
                  actionType === "approve"
                    ? "bg-[#245B45] hover:bg-[#1E2420] text-[#F5F2EB]"
                    : "bg-[#BA1A1A] hover:bg-[#93000A] text-[#F5F2EB]"
                }`}
              >
                {isSubmittingAction ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : actionType === "approve" ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Confirm Approval</span>
                  </>
                ) : (
                  <>
                    <X className="w-3.5 h-3.5" />
                    <span>Confirm Rejection</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        defaultTab="login"
      />

      <Footer />
    </div>
  );
}
