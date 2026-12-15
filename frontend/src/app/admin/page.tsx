"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  ShieldAlert,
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
  Eye,
  QrCode,
  MessageSquare,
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
  ClaimAiExplanationResponse,
} from "../../services/api";
import { Claim, StoredItemReport, UserProfile, CAMPUS_LOCATIONS } from "../../types/item";

export default function AdminDashboardPage() {
  const { user, token, isLoading: authLoading } = useAuth();

  const [claims, setClaims] = useState<Claim[]>([]);
  const [isFetchingClaims, setIsFetchingClaims] = useState(false);
  const isLoading = authLoading || isFetchingClaims;
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "approved" | "rejected">("pending");
  const [searchQuery, setSearchQuery] = useState("");

  const [selectedClaim, setSelectedClaim] = useState<Claim | null>(null);
  const [actionType, setActionType] = useState<"approve" | "reject" | null>(null);
  const [actionNotes, setActionNotes] = useState("");
  const [isSubmittingAction, setIsSubmittingAction] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [qrModalItem, setQrModalItem] = useState<StoredItemReport | null>(null);
  const [chatModalClaim, setChatModalClaim] = useState<{ id: string; title: string } | null>(null);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);

  const [authModalOpen, setAuthModalOpen] = useState(false);

  const [aiExplanations, setAiExplanations] = useState<{ [claimId: string]: ClaimAiExplanationResponse | null }>({});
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
      console.warn("AI explanation fetch fallback:", err);
    } finally {
      setLoadingAi((prev) => ({ ...prev, [claimId]: false }));
    }
  };

  const loadClaims = useCallback(async () => {
    if (!token || user?.role !== "admin") return;

    setIsFetchingClaims(true);
    setError(null);
    try {
      const result = await fetchAdminClaims(
        token,
        statusFilter === "all" ? undefined : statusFilter
      );
      setClaims(result.data || []);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Failed to load administrative claim records.";
      setError(message);
    } finally {
      setIsFetchingClaims(false);
    }
  }, [token, user, statusFilter]);

  useEffect(() => {
    let isMounted = true;
    if (!authLoading && token && user?.role === "admin") {
      fetchAdminClaims(token, statusFilter === "all" ? undefined : statusFilter)
        .then((result) => {
          if (isMounted) {
            setClaims(result.data || []);
          }
        })
        .catch((err: unknown) => {
          if (isMounted) {
            const message =
              err instanceof Error
                ? err.message
                : "Failed to load administrative claim records.";
            setError(message);
          }
        });
    }

    return () => {
      isMounted = false;
    };
  }, [authLoading, token, user, statusFilter]);

  const getLocationName = (locId: string) => {
    return CAMPUS_LOCATIONS.find((l) => l.id === locId)?.name?.split(" (")[0] || locId;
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
        ? "Verified ownership with secret verification detail and claimant evidence. Ready for pickup at Sylhet City Lost & Found collection point."
        : "Secret verification details and proof provided do not correspond with the recovered item records."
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

    const claimId = selectedClaim._id || (selectedClaim as unknown as { id: string }).id;

    try {
      await updateClaimStatus(
        claimId,
        actionType === "approve" ? "approved" : "rejected",
        actionNotes.trim(),
        token
      );

      setSuccessBanner(
        actionType === "approve"
          ? `Claim #${claimId.slice(-6)} approved. Item status updated to claimed.`
          : `Claim #${claimId.slice(-6)} rejected.`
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
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    const claimant = typeof c.claimantId === "object" ? c.claimantId : null;
    const item = typeof c.itemId === "object" ? (c.itemId as StoredItemReport) : null;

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
    <div className="min-h-screen flex flex-col bg-[#101311] text-[#F3F4EF]">
      <Navbar onOpenAuth={() => setAuthModalOpen(true)} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Header & Refresh */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#252E27]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#45B58A]">
              Human Verification Gate
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F3F4EF] tracking-tight mt-1">
              Admin Verification Portal
            </h1>
            <p className="text-xs sm:text-sm text-[#9AA49C] mt-1">
              Review ownership claims, verify secret proofs, and authorize pickup slips.
            </p>
          </div>

          {user?.role === "admin" && (
            <button
              type="button"
              onClick={loadClaims}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#252E27] bg-[#161B18] hover:bg-[#1C231E] text-xs font-medium text-[#F3F4EF] transition-colors disabled:opacity-50 self-start sm:self-auto cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 text-[#45B58A] ${
                  isLoading ? "animate-spin" : ""
                }`}
              />
              <span>Refresh Claims</span>
            </button>
          )}
        </div>

        {/* KPI Strip */}
        {user?.role === "admin" && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
            <div className="bg-[#161B18] border border-[#252E27] rounded-xl p-4 flex items-center justify-between">
              <div>
                <span className="text-xs text-[#9AA49C] block">Total Claims</span>
                <span className="font-display text-2xl font-bold text-[#F3F4EF] mt-0.5 block">
                  {claims.length}
                </span>
              </div>
              <span className="w-9 h-9 rounded-lg bg-[#101311] border border-[#252E27] flex items-center justify-center text-[#45B58A]">
                <ShieldCheck className="w-4 h-4" />
              </span>
            </div>

            <div className="bg-[#161B18] border border-[#252E27] rounded-xl p-4 flex items-center justify-between">
              <div>
                <span className="text-xs text-amber-300 block">Pending Review</span>
                <span className="font-display text-2xl font-bold text-amber-300 mt-0.5 block">
                  {pendingCount}
                </span>
              </div>
              <span className="w-9 h-9 rounded-lg bg-amber-500/10 border border-amber-500/25 flex items-center justify-center text-amber-300">
                <Clock className="w-4 h-4" />
              </span>
            </div>

            <div className="bg-[#161B18] border border-[#252E27] rounded-xl p-4 flex items-center justify-between">
              <div>
                <span className="text-xs text-[#45B58A] block">Approved</span>
                <span className="font-display text-2xl font-bold text-[#45B58A] mt-0.5 block">
                  {approvedCount}
                </span>
              </div>
              <span className="w-9 h-9 rounded-lg bg-[#45B58A]/10 border border-[#45B58A]/25 flex items-center justify-center text-[#45B58A]">
                <CheckCircle2 className="w-4 h-4" />
              </span>
            </div>

            <div className="bg-[#161B18] border border-[#252E27] rounded-xl p-4 flex items-center justify-between">
              <div>
                <span className="text-xs text-rose-300 block">Rejected</span>
                <span className="font-display text-2xl font-bold text-rose-300 mt-0.5 block">
                  {rejectedCount}
                </span>
              </div>
              <span className="w-9 h-9 rounded-lg bg-rose-500/10 border border-rose-500/25 flex items-center justify-center text-rose-300">
                <XCircle className="w-4 h-4" />
              </span>
            </div>
          </div>
        )}

        {successBanner && (
          <div className="p-3.5 rounded-xl bg-[#161B18] border border-[#45B58A]/40 text-[#45B58A] text-xs flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span className="font-medium">{successBanner}</span>
            </div>
            <button
              type="button"
              onClick={() => setSuccessBanner(null)}
              className="p-1 text-[#9AA49C] hover:text-[#F3F4EF] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {authLoading ? (
          <div className="bg-[#161B18] rounded-2xl border border-[#252E27] p-12 text-center space-y-2">
            <RefreshCw className="w-6 h-6 animate-spin text-[#45B58A] mx-auto mb-2" />
            <p className="text-xs text-[#9AA49C]">Verifying administrative access permissions...</p>
          </div>
        ) : !user ? (
          <div className="bg-[#161B18] rounded-2xl border border-[#252E27] p-10 text-center max-w-md mx-auto space-y-4">
            <div className="w-12 h-12 bg-[#101311] text-[#45B58A] border border-[#252E27] rounded-xl flex items-center justify-center mx-auto">
              <Lock className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h2 className="font-display text-lg font-bold text-[#F3F4EF]">Administrator Sign-In Required</h2>
              <p className="text-xs text-[#9AA49C]">
                Sign in with an administrator account to access the ownership claim review queue.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#45B58A] hover:bg-[#4EC497] text-[#0D120F] font-semibold text-xs transition-colors cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              Sign In to Admin Console
            </button>
          </div>
        ) : user.role !== "admin" ? (
          <div className="bg-[#161B18] rounded-2xl border border-rose-900/50 p-10 text-center max-w-md mx-auto space-y-4">
            <div className="w-12 h-12 bg-rose-950/30 text-rose-400 border border-rose-800/40 rounded-xl flex items-center justify-center mx-auto">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h2 className="font-display text-lg font-bold text-[#F3F4EF]">Administrator Privileges Required</h2>
              <p className="text-xs text-[#9AA49C] leading-relaxed">
                Your account (<strong className="text-[#F3F4EF]">{user.email}</strong>) is signed in as a citizen. Ownership verification is restricted to authorized staff.
              </p>
            </div>
            <Link
              href="/"
              className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-[#1C231E] border border-[#252E27] hover:bg-[#252E27] text-[#F3F4EF] font-medium text-xs transition-colors"
            >
              Return to Feed
            </Link>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Filter & Search Bar */}
            <div className="bg-[#161B18] rounded-xl border border-[#252E27] p-3.5 flex flex-col md:flex-row items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 w-full md:w-auto overflow-x-auto tabular-nums">
                {(["all", "pending", "approved", "rejected"] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setStatusFilter(tab)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors flex items-center gap-1.5 shrink-0 cursor-pointer ${
                      statusFilter === tab
                        ? "bg-[#45B58A] text-[#0D120F] font-semibold"
                        : "text-[#9AA49C] hover:text-[#F3F4EF] hover:bg-[#1C231E]"
                    }`}
                  >
                    <span>{tab}</span>
                    {tab === "pending" && pendingCount > 0 && (
                      <span
                        className={`text-[11px] ${
                          statusFilter === tab ? "text-[#0D120F]/80" : "text-[#6D7870]"
                        }`}
                      >
                        ({pendingCount})
                      </span>
                    )}
                  </button>
                ))}
              </div>

              <div className="relative w-full md:w-72">
                <Search className="w-3.5 h-3.5 text-[#6D7870] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search claimant, email, item..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-3 py-2 rounded-lg border border-[#252E27] text-xs bg-[#101311] text-[#F3F4EF] placeholder:text-[#6D7870] linear-input-focus"
                />
              </div>
            </div>

            {error && (
              <div className="p-3.5 rounded-xl bg-rose-950/30 border border-rose-900/50 text-rose-300 text-xs flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold">Error loading claims:</span>
                  <p className="mt-0.5">{error}</p>
                </div>
              </div>
            )}

            {isLoading ? (
              <div className="bg-[#161B18] rounded-2xl border border-[#252E27] p-12 text-center space-y-2">
                <RefreshCw className="w-6 h-6 animate-spin text-[#45B58A] mx-auto mb-2" />
                <p className="text-xs text-[#9AA49C]">Loading claims for review...</p>
              </div>
            ) : filteredClaims.length === 0 ? (
              <div className="bg-[#161B18] rounded-2xl border border-[#252E27] p-12 text-center space-y-2">
                <CheckCircle2 className="w-8 h-8 text-[#45B58A] mx-auto" />
                <h3 className="font-display text-base font-semibold text-[#F3F4EF]">Queue is clear</h3>
                <p className="text-xs text-[#9AA49C] max-w-sm mx-auto">
                  {statusFilter === "pending"
                    ? "There are currently no pending ownership claims awaiting review."
                    : `No ${statusFilter} claims found.`}
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                {filteredClaims.map((claim) => {
                  const claimId = claim._id || (claim as unknown as { id: string }).id;
                  const item =
                    typeof claim.itemId === "object" && claim.itemId
                      ? (claim.itemId as StoredItemReport)
                      : null;
                  const claimant =
                    typeof claim.claimantId === "object" && claim.claimantId
                      ? (claim.claimantId as UserProfile)
                      : null;

                  return (
                    <article
                      key={claimId}
                      className="rounded-2xl bg-[#161B18] border border-[#252E27] overflow-hidden"
                    >
                      {/* Header */}
                      <div className="px-5 py-3.5 bg-[#121614] border-b border-[#252E27] flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <span
                            className={`px-2.5 py-0.5 rounded-md text-[11px] font-semibold uppercase tracking-wider inline-flex items-center gap-1.5 ${
                              claim.status === "approved"
                                ? "bg-[#45B58A]/12 text-[#45B58A] border border-[#45B58A]/30"
                                : claim.status === "rejected"
                                ? "bg-rose-500/12 text-rose-300 border border-rose-500/30"
                                : "bg-amber-500/12 text-amber-300 border border-amber-500/30"
                            }`}
                          >
                            {claim.status === "approved" ? (
                              <CheckCircle2 className="w-3 h-3" />
                            ) : claim.status === "rejected" ? (
                              <XCircle className="w-3 h-3" />
                            ) : (
                              <Clock className="w-3 h-3" />
                            )}
                            {claim.status}
                          </span>

                          <span className="text-xs text-[#9AA49C] font-mono tabular-nums">
                            Claim #{claimId.slice(-8).toUpperCase()}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 flex-wrap">
                          <button
                            type="button"
                            onClick={() => {
                              if (item) setQrModalItem(item);
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-[#161B18] hover:bg-[#1C231E] text-[#F3F4EF] border border-[#252E27] text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                            title="Print intake QR sticker for this item"
                          >
                            <QrCode className="w-3.5 h-3.5 text-[#45B58A]" />
                            <span>Print QR Tag</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setChatModalClaim({
                                id: claimId,
                                title: item?.title || `Claim #${claimId.slice(-6)}`,
                              });
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-[#161B18] hover:bg-[#1C231E] text-[#45B58A] border border-[#45B58A]/30 text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                            title="Open handover coordination chat"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            <span>Handover Chat</span>
                          </button>

                          <span className="text-[11px] text-[#6D7870] ml-1 tabular-nums">
                            {formatDate(claim.createdAt)}
                          </span>
                        </div>
                      </div>

                      {/* Body with clean hairline sections */}
                      <div className="p-5 sm:p-6 divide-y divide-[#222A24] space-y-5">
                        {/* Claimant + Item */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pb-5">
                          <div className="space-y-2">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6D7870] block">
                              Claimant Profile
                            </span>
                            {claimant ? (
                              <div className="space-y-1 text-xs text-[#9AA49C]">
                                <div className="flex items-center gap-2">
                                  <User className="w-3.5 h-3.5 text-[#45B58A]" />
                                  <strong className="text-sm font-semibold text-[#F3F4EF]">
                                    {claimant.name}
                                  </strong>
                                </div>
                                <div className="pl-5.5 space-y-0.5">
                                  <div>
                                    Email: <span className="text-[#F3F4EF]">{claimant.email}</span>
                                  </div>
                                  {claimant.studentId && (
                                    <div>
                                      ID: <span className="text-[#F3F4EF] font-mono">{claimant.studentId}</span>
                                    </div>
                                  )}
                                  {claimant.phone && (
                                    <div>
                                      Phone: <span className="text-[#F3F4EF] font-mono">{claimant.phone}</span>
                                    </div>
                                  )}
                                </div>
                              </div>
                            ) : (
                              <div className="text-xs text-[#6D7870]">User #{String(claim.claimantId)}</div>
                            )}
                          </div>

                          <div className="space-y-2">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6D7870] block">
                              Recovered Item
                            </span>
                            {item ? (
                              <div className="flex items-start gap-3 text-xs text-[#9AA49C]">
                                <div className="w-14 h-14 rounded-lg bg-[#101311] border border-[#252E27] overflow-hidden shrink-0">
                                  <SafeItemImage
                                    src={item.imageUrls?.[0] || item.images?.[0]?.previewUrl}
                                    alt={item.title}
                                    className="w-full h-full object-cover"
                                    fallback={<ShieldCheck className="w-5 h-5 text-[#45B58A]" />}
                                  />
                                </div>
                                <div className="space-y-1 min-w-0 flex-1">
                                  <div className="flex items-center justify-between gap-2">
                                    <h4 className="text-sm font-semibold text-[#F3F4EF] truncate">
                                      {item.title}
                                    </h4>
                                    <span className="text-[11px] text-[#6D7870] capitalize shrink-0">
                                      {item.category?.replace("_", " ")}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-1.5">
                                    <MapPin className="w-3.5 h-3.5 text-[#6D7870] shrink-0" />
                                    <span className="truncate">{getLocationName(item.campusLocation)}</span>
                                  </div>
                                  <div className="flex items-center gap-1.5 tabular-nums">
                                    <Calendar className="w-3.5 h-3.5 text-[#6D7870] shrink-0" />
                                    <span>{formatDate(item.dateTime)}</span>
                                  </div>
                                </div>
                              </div>
                            ) : (
                              <div className="text-xs text-[#6D7870]">Report #{String(claim.itemId)}</div>
                            )}
                          </div>
                        </div>

                        {/* Secret Verification Comparison */}
                        <div className="py-5 space-y-3">
                          <div className="flex items-center gap-2">
                            <KeyRound className="w-3.5 h-3.5 text-[#45B58A]" />
                            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#F3F4EF]">
                              Ownership Verification
                            </h3>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-1.5">
                              <span className="text-xs font-medium text-[#45B58A] flex items-center gap-1.5">
                                <Lock className="w-3.5 h-3.5" />
                                Finder&apos;s Secret Detail
                              </span>
                              <p className="text-xs text-[#F3F4EF] bg-[#101311] p-3 rounded-xl border border-[#45B58A]/35 leading-relaxed font-mono">
                                {item?.secretVerificationDetail || (
                                  <span className="text-[#6D7870]">
                                    No secret detail was recorded at intake.
                                  </span>
                                )}
                              </p>
                            </div>

                            <div className="space-y-1.5">
                              <span className="text-xs font-medium text-[#F3F4EF] flex items-center gap-1.5">
                                <KeyRound className="w-3.5 h-3.5 text-[#45B58A]" />
                                Claimant&apos;s Answer
                              </span>
                              <p className="text-xs text-[#F3F4EF] bg-[#101311] p-3 rounded-xl border border-[#252E27] leading-relaxed font-mono">
                                {claim.secretVerificationAnswer}
                              </p>
                            </div>
                          </div>

                          {claim.proofDetails && (
                            <div className="space-y-1.5 pt-1">
                              <span className="text-xs font-medium text-[#9AA49C] block">
                                Physical Proof Description
                              </span>
                              <p className="text-xs text-[#F3F4EF] leading-relaxed whitespace-pre-wrap bg-[#101311] p-3 rounded-xl border border-[#252E27]">
                                {claim.proofDetails}
                              </p>
                            </div>
                          )}
                        </div>

                        {/* AI Match Explanation */}
                        <div className="py-4">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Sparkles className="w-4 h-4 text-[#45B58A]" />
                              <span className="text-xs font-semibold text-[#F3F4EF]">
                                AI Match Explanation
                              </span>
                            </div>

                            <button
                              type="button"
                              onClick={() => toggleAiExplanation(claimId)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#101311] hover:bg-[#1C231E] text-[#45B58A] border border-[#252E27] transition-colors cursor-pointer"
                            >
                              {loadingAi[claimId] ? (
                                <RefreshCw className="w-3 h-3 animate-spin" />
                              ) : expandedAi[claimId] ? (
                                <>
                                  <span>Hide</span>
                                  <ChevronUp className="w-3.5 h-3.5" />
                                </>
                              ) : (
                                <>
                                  <Eye className="w-3.5 h-3.5" />
                                  <span>Inspect Factors</span>
                                  <ChevronDown className="w-3.5 h-3.5" />
                                </>
                              )}
                            </button>
                          </div>

                          {expandedAi[claimId] && (
                            <div className="mt-4 space-y-3">
                              {loadingAi[claimId] ? (
                                <div className="py-4 text-center text-xs text-[#9AA49C] flex items-center justify-center gap-2">
                                  <RefreshCw className="w-4 h-4 animate-spin text-[#45B58A]" />
                                  <span>Querying AI service...</span>
                                </div>
                              ) : aiExplanations[claimId] ? (
                                (() => {
                                  const ai = aiExplanations[claimId]!;
                                  return (
                                    <div className="space-y-3">
                                      <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-[#101311] rounded-xl border border-[#252E27]">
                                        <div className="flex items-center gap-3">
                                          <div className="font-mono text-lg font-bold text-[#F3F4EF] tabular-nums">
                                            {ai.matchScore}%
                                          </div>
                                          <span
                                            className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                                              ai.matchScore >= 80
                                                ? "bg-[#45B58A]/15 text-[#45B58A]"
                                                : ai.matchScore >= 60
                                                ? "bg-amber-500/15 text-amber-300"
                                                : "bg-[#1C231E] text-[#9AA49C]"
                                            }`}
                                          >
                                            {ai.matchScore >= 80
                                              ? "High Confidence"
                                              : ai.matchScore >= 60
                                              ? "Moderate"
                                              : "Low Confidence"}
                                          </span>
                                        </div>
                                        <p className="text-xs text-[#9AA49C] max-w-md leading-relaxed">
                                          {ai.explanation}
                                        </p>
                                      </div>

                                      <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5 tabular-nums">
                                        {[
                                          { label: "Visual", key: "visual", weight: ai.effectiveWeights?.visual ?? 0, score: ai.subScores?.visual ?? null, unit: "CLIP" },
                                          { label: "Text", key: "textual", weight: ai.effectiveWeights?.textual ?? 0, score: ai.subScores?.textual ?? null, unit: "S-BERT" },
                                          { label: "Location", key: "location", weight: ai.effectiveWeights?.location ?? 0, score: ai.subScores?.location ?? null, unit: "Zone" },
                                          { label: "Time", key: "time", weight: ai.effectiveWeights?.time ?? 0, score: ai.subScores?.time ?? null, unit: "Decay" },
                                          { label: "Attributes", key: "attribute", weight: ai.effectiveWeights?.attribute ?? 0, score: ai.subScores?.attribute ?? null, unit: "Brand/Color" },
                                        ].map((f) => (
                                          <div key={f.key} className="p-2.5 rounded-xl bg-[#101311] border border-[#252E27] space-y-1.5">
                                            <div className="flex items-center justify-between text-[11px]">
                                              <span className="font-medium text-[#F3F4EF]">{f.label}</span>
                                              <span className="text-[#45B58A] font-semibold font-mono">
                                                {f.score !== null ? `${f.score}%` : "N/A"}
                                              </span>
                                            </div>
                                            <div className="w-full bg-[#1C231E] h-1.5 rounded-full overflow-hidden">
                                              <div
                                                className="h-full bg-[#45B58A]"
                                                style={{ width: `${f.score || 0}%` }}
                                              />
                                            </div>
                                            <div className="flex items-center justify-between text-[10px] text-[#6D7870]">
                                              <span>w={Math.round(f.weight * 100)}%</span>
                                              <span>{f.unit}</span>
                                            </div>
                                          </div>
                                        ))}
                                      </div>

                                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                                        <div className="p-3 bg-[#101311] rounded-xl border border-[#252E27] space-y-1">
                                          <span className="text-[11px] font-semibold text-[#45B58A] block">
                                            Visual Cues
                                          </span>
                                          {ai.visualCues && ai.visualCues.length > 0 ? (
                                            <ul className="space-y-0.5 text-[11px] text-[#F3F4EF] list-disc list-inside">
                                              {ai.visualCues.map((c, idx) => (
                                                <li key={idx}>{c}</li>
                                              ))}
                                            </ul>
                                          ) : (
                                            <span className="text-[11px] text-[#6D7870]">No visual cues available.</span>
                                          )}
                                        </div>

                                        <div className="p-3 bg-[#101311] rounded-xl border border-[#252E27] space-y-1">
                                          <span className="text-[11px] font-semibold text-[#45B58A] block">
                                            Text Cues
                                          </span>
                                          {ai.textualCues && ai.textualCues.length > 0 ? (
                                            <ul className="space-y-0.5 text-[11px] text-[#F3F4EF] list-disc list-inside">
                                              {ai.textualCues.map((c, idx) => (
                                                <li key={idx}>{c}</li>
                                              ))}
                                            </ul>
                                          ) : (
                                            <span className="text-[11px] text-[#6D7870]">No textual cues available.</span>
                                          )}
                                        </div>
                                      </div>

                                      <div className="p-2.5 rounded-xl bg-[#101311] border border-[#252E27] text-[11px] text-[#9AA49C] flex items-center gap-2">
                                        <ShieldAlert className="w-3.5 h-3.5 text-[#45B58A] shrink-0" />
                                        <span>{ai.humanVerificationGuidance}</span>
                                      </div>
                                    </div>
                                  );
                                })()
                              ) : (
                                <div className="py-3 text-center text-xs text-[#9AA49C]">
                                  Could not retrieve AI explanation.
                                </div>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Decision Bar */}
                        <div className="pt-4">
                          {claim.status === "pending" ? (
                            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                              <div className="text-xs text-[#9AA49C]">
                                <strong className="text-[#F3F4EF] block mb-0.5">Decision Required</strong>
                                <span>Verify secret proof before authorizing release.</span>
                              </div>

                              <div className="flex items-center gap-2.5 w-full sm:w-auto">
                                <button
                                  type="button"
                                  onClick={() => openActionModal(claim, "reject")}
                                  className="flex-1 sm:flex-initial px-4 py-2 rounded-lg border border-[#252E27] bg-[#101311] hover:bg-rose-950/30 hover:border-rose-800/50 text-rose-300 text-xs font-medium transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
                                >
                                  <X className="w-3.5 h-3.5" />
                                  Reject
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openActionModal(claim, "approve")}
                                  className="flex-1 sm:flex-initial px-4 py-2 rounded-lg bg-[#45B58A] hover:bg-[#4EC497] text-[#0D120F] text-xs font-semibold transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  Approve Ownership
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div
                              className={`p-3.5 rounded-xl text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-[#101311] border ${
                                claim.status === "approved"
                                  ? "border-[#45B58A]/35 text-[#45B58A]"
                                  : "border-rose-900/40 text-rose-300"
                              }`}
                            >
                              <div className="space-y-0.5">
                                <div className="font-semibold flex items-center gap-1.5">
                                  {claim.status === "approved" ? (
                                    <CheckCircle2 className="w-3.5 h-3.5 text-[#45B58A]" />
                                  ) : (
                                    <XCircle className="w-3.5 h-3.5 text-rose-400" />
                                  )}
                                  <span>Resolved as {claim.status.toUpperCase()}</span>
                                </div>
                                {claim.reviewNotes && (
                                  <p className="text-[#9AA49C] pl-5">&ldquo;{claim.reviewNotes}&rdquo;</p>
                                )}
                              </div>

                              <span className="text-[11px] text-[#6D7870] shrink-0 tabular-nums">
                                Reviewed {formatDate(claim.reviewedAt)}
                              </span>
                            </div>
                          )}
                        </div>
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

      {selectedClaim && actionType && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 linear-modal-backdrop">
          <div className="bg-[#161B18] rounded-2xl max-w-lg w-full p-6 border border-[#252E27] linear-modal-container space-y-4 text-[#F3F4EF]">
            <div className="flex items-center justify-between pb-3 border-b border-[#252E27]">
              <div className="flex items-center gap-2.5">
                {actionType === "approve" ? (
                  <span className="p-2 bg-[#101311] text-[#45B58A] border border-[#252E27] rounded-lg">
                    <CheckCircle2 className="w-4 h-4" />
                  </span>
                ) : (
                  <span className="p-2 bg-rose-950/30 text-rose-400 border border-rose-800/40 rounded-lg">
                    <AlertTriangle className="w-4 h-4" />
                  </span>
                )}
                <h3 className="font-display text-base font-bold text-[#F3F4EF]">
                  {actionType === "approve" ? "Approve Ownership Claim" : "Reject Ownership Claim"}
                </h3>
              </div>
              <button
                type="button"
                onClick={closeActionModal}
                className="p-1.5 rounded-lg text-[#9AA49C] hover:text-[#F3F4EF] hover:bg-[#1C231E] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {actionError && (
              <div className="p-3 bg-rose-950/30 border border-rose-800/50 text-rose-300 rounded-xl text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>{actionError}</span>
              </div>
            )}

            <p className="text-xs text-[#9AA49C] leading-relaxed">
              {actionType === "approve"
                ? "Approving verifies ownership, updates the item status to claimed, and rejects any conflicting claims."
                : "Rejecting keeps the item active so the rightful owner can submit verification proof."}
            </p>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#F3F4EF]">
                Staff Review Notes <span className="text-[#45B58A]">*</span>
              </label>
              <textarea
                rows={3}
                value={actionNotes}
                onChange={(e) => setActionNotes(e.target.value)}
                placeholder="Enter pickup details, desk hours, or rejection reason..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#252E27] bg-[#101311] text-xs text-[#F3F4EF] placeholder:text-[#6D7870] linear-input-focus leading-relaxed"
              />
              <span className="text-[11px] text-[#6D7870] block">
                Visible to the claimant in their &ldquo;My Claims&rdquo; dashboard.
              </span>
            </div>

            <div className="pt-3 border-t border-[#252E27] flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={closeActionModal}
                disabled={isSubmittingAction}
                className="px-4 py-2 rounded-lg text-xs font-medium text-[#9AA49C] hover:text-[#F3F4EF] hover:bg-[#1C231E] transition-colors disabled:opacity-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmAction}
                disabled={isSubmittingAction || !actionNotes.trim()}
                className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer ${
                  actionType === "approve"
                    ? "bg-[#45B58A] hover:bg-[#4EC497] text-[#0D120F]"
                    : "bg-rose-600 hover:bg-rose-500 text-white"
                }`}
              >
                {isSubmittingAction ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Processing...</span>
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
