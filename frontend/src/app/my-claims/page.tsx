"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  XCircle,
  AlertCircle,
  MapPin,
  RefreshCw,
  ArrowLeft,
  LogIn,
  Search,
  Tag,
  Printer,
  X,
  Building2,
  ChevronDown,
  ChevronUp,
  MessageSquare,
} from "lucide-react";
import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import AuthModal from "../../components/AuthModal";
import AnonymousChatModal from "../../components/AnonymousChatModal";
import { useAuth } from "../../context/AuthContext";
import { fetchMyClaims, resolveImageUrl } from "../../services/api";
import { Claim, StoredItemReport, formatSylhetLocation } from "../../types/item";
import SafeItemImage from "../../components/SafeItemImage";

export default function MyClaimsPage() {
  const { user, token, isLoading: authLoading } = useAuth();
  const [claims, setClaims] = useState<Claim[]>([]);
  const [isFetchingClaims, setIsFetchingClaims] = useState(false);
  const isLoading = authLoading || isFetchingClaims;
  const [error, setError] = useState<string | null>(null);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<"login" | "register">("login");
  const [filterStatus, setFilterStatus] = useState<"all" | "approved" | "pending" | "rejected">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [activePassClaim, setActivePassClaim] = useState<Claim | null>(null);
  const [chatClaim, setChatClaim] = useState<Claim | null>(null);
  const [expandedClaims, setExpandedClaims] = useState<{ [id: string]: boolean }>({});

  const toggleDetails = (id: string) => {
    setExpandedClaims((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const loadClaims = useCallback(async (signal?: AbortSignal) => {
    if (!token) return;

    setIsFetchingClaims(true);
    setError(null);
    try {
      const data = await fetchMyClaims(token, signal);
      if (signal?.aborted) return;
      setClaims(data);
    } catch (err: unknown) {
      if (signal?.aborted || (err instanceof DOMException && err.name === "AbortError")) return;
      const message =
        err instanceof Error
          ? err.message
          : "Could not load claims. Please try again.";
      setError(message);
    } finally {
      if (!signal?.aborted) {
        setIsFetchingClaims(false);
      }
    }
  }, [token]);

  useEffect(() => {
    if (authLoading) return;

    setClaims([]);
    setError(null);
    setActivePassClaim(null);
    setChatClaim(null);
    setExpandedClaims({});
    setFilterStatus("all");
    setSearchQuery("");

    if (!user || !token) {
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
  }, [authLoading, user?._id, user, token, loadClaims]);

  const getLocationText = (item: StoredItemReport) => {
    const zoneId = item.location?.campusZone || item.campusLocation || "";
    const specific = item.location?.specificLocation || item.specificLocation || "";
    const zoneName = formatSylhetLocation(zoneId);

    if (specific && zoneName && zoneName !== "Sylhet") return `${specific}, ${zoneName}`;
    return specific || zoneName || "Sylhet";
  };

  const formatDate = (dateStr?: string | null) => {
    if (!dateStr) return "";
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    } catch {
      return dateStr;
    }
  };

  const stats = useMemo(() => {
    const total = claims.length;
    const approved = claims.filter((c) => c.status === "approved").length;
    const pending = claims.filter((c) => c.status === "pending").length;
    const rejected = claims.filter((c) => c.status === "rejected").length;
    return { total, approved, pending, rejected };
  }, [claims]);

  const filteredClaims = useMemo(() => {
    return claims.filter((claim) => {
      if (filterStatus !== "all" && claim.status !== filterStatus) return false;
      if (searchQuery.trim() !== "") {
        const q = searchQuery.toLowerCase().trim();
        const item =
          typeof claim.itemId === "object" && claim.itemId
            ? (claim.itemId as StoredItemReport)
            : null;
        const titleMatch = item?.title?.toLowerCase().includes(q);
        const categoryMatch = item?.category?.toLowerCase().includes(q);
        if (!titleMatch && !categoryMatch) return false;
      }
      return true;
    });
  }, [claims, filterStatus, searchQuery]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F3F0EA] text-[#1E2420]">
      <Navbar
        onOpenAuth={(tab) => {
          setAuthModalTab(tab);
          setAuthModalOpen(true);
        }}
      />

      <main className="flex-1 max-w-5xl w-full mx-auto px-6 lg:px-12 py-8 lg:py-12 flex flex-col gap-6 page-enter">
        {/* Top Breadcrumb & Refresh */}
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 font-label text-[13px] font-medium text-[#3F4742] hover:text-[#1E2420] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </Link>

          {user && (
            <button
              type="button"
              onClick={() => void loadClaims()}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#FAF8F4] border border-[#DDD7CB] font-label text-[13px] font-medium text-[#245B45] hover:bg-[#ECE8DE] transition cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
              <span>Refresh</span>
            </button>
          )}
        </div>

        {/* Page Title & User Pill */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#DDD7CB]">
          <div>
            <h1 className="font-display text-[28px] leading-[34px] lg:text-[40px] lg:leading-[48px] font-semibold tracking-[-0.4px] text-[#1E2420]">
              My <span className="italic text-[#245B45]">Claims</span>
            </h1>
            <p className="font-body text-[14px] leading-[22px] text-[#3F4742] mt-1">
              Check the status of your claimed items, view pickup slips, and coordinate safe handovers.
            </p>
          </div>

          {user && (
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FAF8F4] border border-[#DDD7CB] font-body text-[12px] text-[#3F4742] shrink-0 self-start sm:self-auto">
              Logged in as <strong className="text-[#1E2420]">{user.name}</strong>
            </span>
          )}
        </div>

        {/* Filter Tabs & Search */}
        {user && claims.length > 0 && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-2xl bg-[#ECE8DE] border border-[#DDD7CB]">
            <div className="inline-flex flex-wrap items-center gap-1.5 p-1 rounded-lg bg-[#F3F0EA] border border-[#DDD7CB]">
              {[
                { id: "all", label: "All", count: stats.total },
                { id: "approved", label: "Approved", count: stats.approved },
                { id: "pending", label: "Under Review", count: stats.pending },
                { id: "rejected", label: "Declined", count: stats.rejected },
              ].map((tab) => {
                const isActive = filterStatus === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilterStatus(tab.id as typeof filterStatus)}
                    className={`px-3.5 py-1.5 rounded-md font-label text-[13px] font-medium tabular-nums transition-colors cursor-pointer ${
                      isActive
                        ? "bg-[#245B45] text-[#F5F2EB] shadow-xs"
                        : "text-[#3F4742] hover:text-[#1E2420]"
                    }`}
                  >
                    {tab.label} ({tab.count})
                  </button>
                );
              })}
            </div>

            <div className="relative w-full sm:w-64">
              <Search
                className="w-4 h-4 text-[#3F4742] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by title..."
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#FAF8F4] border border-[#DDD7CB] text-[#1E2420] font-body text-[13px] placeholder:text-[#545D57] focus:border-[#245B45] focus:ring-2 focus:ring-[#245B45]/15 focus:outline-none transition"
              />
            </div>
          </div>
        )}

        {/* Content States */}
        {authLoading ? (
          <div className="rounded-2xl bg-[#FAF8F4] border border-[#DDD7CB] p-12 text-center text-[13px] font-medium text-[#3F4742] shadow-xs">
            <RefreshCw className="w-6 h-6 animate-spin text-[#245B45] mx-auto mb-2" />
            Verifying your session...
          </div>
        ) : !user ? (
          <div className="rounded-2xl bg-[#FAF8F4] border border-[#DDD7CB] p-10 text-center max-w-md mx-auto space-y-4 shadow-xs">
            <div className="w-11 h-11 bg-[#E2F0E4] text-[#245B45] rounded-xl flex items-center justify-center mx-auto">
              <LogIn className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h2 className="font-headline text-[22px] font-semibold text-[#1E2420]">
                Sign in to view your claims
              </h2>
              <p className="font-body text-[13px] text-[#3F4742]">
                Sign in to track your ownership claim statuses, pickup slips, and handover chats.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setAuthModalTab("login");
                setAuthModalOpen(true);
              }}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#245B45] hover:bg-[#1E2420] text-[#F5F2EB] font-label text-[13px] font-medium transition cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>Sign In</span>
            </button>
          </div>
        ) : error ? (
          <div className="p-4 rounded-xl bg-[#FCE2DF]/60 border border-[#BA1A1A]/30 text-[#520808] text-[13px] flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-[#BA1A1A] shrink-0" />
            <span>{error}</span>
          </div>
        ) : isLoading ? (
          <div className="rounded-2xl bg-[#FAF8F4] border border-[#DDD7CB] p-12 text-center text-[13px] text-[#3F4742] shadow-xs">
            <RefreshCw className="w-6 h-6 animate-spin text-[#245B45] mx-auto mb-2" />
            Loading claims...
          </div>
        ) : claims.length === 0 ? (
          <div className="rounded-2xl bg-[#FAF8F4] border border-[#DDD7CB] p-10 text-center space-y-3 shadow-xs">
            <h3 className="font-headline text-[22px] font-semibold text-[#1E2420]">
              No claims submitted yet
            </h3>
            <p className="font-body text-[14px] text-[#3F4742] max-w-sm mx-auto">
              If you found your item in the lost &amp; found feed, submit a claim to get it back.
            </p>
            <Link
              href="/explore"
              className="inline-block px-5 py-2 rounded-lg bg-[#245B45] hover:bg-[#1E2420] text-[#F5F2EB] font-label text-[13px] font-medium transition"
            >
              Browse Items
            </Link>
          </div>
        ) : filteredClaims.length === 0 ? (
          <div className="rounded-2xl bg-[#FAF8F4] border border-[#DDD7CB] p-10 text-center space-y-2 shadow-xs">
            <h3 className="font-headline text-[20px] font-semibold text-[#1E2420]">
              No matching claims
            </h3>
            <p className="font-body text-[13px] text-[#3F4742]">
              Try clearing your search or switching status filters.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            {filteredClaims.map((claim) => {
              const claimId = claim._id || (claim as unknown as { id: string }).id;
              const item =
                typeof claim.itemId === "object" && claim.itemId
                  ? (claim.itemId as StoredItemReport)
                  : null;

              const isApproved = claim.status === "approved";
              const isRejected = claim.status === "rejected";
              const isPending = claim.status === "pending";
              const isExpanded = !!expandedClaims[claimId];

              const rawUrl =
                (item?.imageUrls && item.imageUrls.length > 0 && item.imageUrls[0]) ||
                (item?.images && item.images.length > 0 && item.images[0].previewUrl) ||
                null;
              const imageUrl = resolveImageUrl(rawUrl);

              return (
                <article
                  key={claimId}
                  className="editorial-card rounded-2xl p-6 flex flex-col gap-4"
                >
                  {/* Top Item Summary Row */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div className="w-16 h-16 rounded-xl overflow-hidden bg-[#ECE8DE] border border-[#DDD7CB] shrink-0">
                        <SafeItemImage
                          src={imageUrl}
                          alt={item?.title || "Item"}
                          containerClassName="w-full h-full"
                          className="w-full h-full object-cover"
                          fallback={<Tag className="w-5 h-5 text-[#245B45]" />}
                        />
                      </div>

                      <div className="flex flex-col gap-1">
                        <span className="font-label text-[12px] text-[#3F4742] tabular-nums">
                          Claim #{claimId.slice(-6).toUpperCase()} · Filed {formatDate(claim.createdAt)}
                        </span>
                        <h2 className="font-headline text-[22px] leading-[28px] font-semibold text-[#1E2420]">
                          {item?.title || "Claimed Item"}
                        </h2>
                        {item && (
                          <p className="font-body text-[12px] text-[#3F4742] flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-[#245B45] shrink-0" />
                            <span>{getLocationText(item)}</span>
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Status Badge */}
                    <div className="self-start sm:self-center shrink-0">
                      {isApproved && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E2F0E4] text-[#0B2B1D] font-label text-[12px] font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#245B45]" />
                          <span>Approved</span>
                        </span>
                      )}
                      {isPending && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F9EBD2] text-[#3B2804] font-label text-[12px] font-medium">
                          <Clock className="w-3.5 h-3.5 text-[#996B1D]" />
                          <span>Under Review</span>
                        </span>
                      )}
                      {isRejected && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FCE2DF] text-[#520808] font-label text-[12px] font-medium">
                          <XCircle className="w-3.5 h-3.5 text-[#BA1A1A]" />
                          <span>Declined</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Status Callout Box */}
                  {isApproved && (
                    <div className="p-4 rounded-xl bg-[#E2F0E4]/50 border border-[#245B45]/25 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex flex-col gap-1">
                        <span className="font-title text-[14px] font-semibold text-[#0B2B1D]">
                          Ready for Collection
                        </span>
                        <p className="font-body text-[13px] text-[#3F4742]">
                          Your ownership is confirmed. Please bring a photo ID to the Lost &amp; Found desk to pick up your item.
                        </p>
                        {claim.reviewNotes && (
                          <p className="font-body text-[12px] italic text-[#245B45] pt-0.5">
                            Note from staff: &ldquo;{claim.reviewNotes}&rdquo;
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => setActivePassClaim(claim)}
                        className="px-4 py-2 rounded-lg bg-[#245B45] hover:bg-[#1E2420] text-[#F5F2EB] font-label text-[13px] font-medium transition shrink-0 self-start sm:self-auto cursor-pointer"
                      >
                        View Pickup Slip
                      </button>
                    </div>
                  )}

                  {isPending && (
                    <div className="p-4 rounded-xl bg-[#F9EBD2]/45 border border-[#B89B63]/40 flex flex-col gap-1">
                      <span className="font-title text-[14px] font-semibold text-[#3B2804]">
                        Review in Progress
                      </span>
                      <p className="font-body text-[13px] text-[#3F4742]">
                        An administrator is reviewing your verification details against the physical item. You will be notified once verified.
                      </p>
                    </div>
                  )}

                  {isRejected && (
                    <div className="p-4 rounded-xl bg-[#FCE2DF]/45 border border-[#BA1A1A]/25 flex flex-col gap-1">
                      <span className="font-title text-[14px] font-semibold text-[#520808]">
                        Claim Declined
                      </span>
                      <p className="font-body text-[13px] text-[#3F4742]">
                        The information provided did not match the records for this item.
                      </p>
                      {claim.reviewNotes && (
                        <p className="font-body text-[12px] italic text-[#520808] mt-0.5">
                          &ldquo;{claim.reviewNotes}&rdquo;
                        </p>
                      )}
                    </div>
                  )}

                  {/* Footer Actions & Accordion */}
                  <div className="pt-3 border-t border-[#DDD7CB]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => toggleDetails(claimId)}
                        className="font-label text-[13px] font-medium text-[#3F4742] hover:text-[#1E2420] inline-flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <span>
                          {isExpanded ? "Hide my submitted details" : "View what I submitted"}
                        </span>
                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => setChatClaim(claim)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#DDD7CB] bg-[#FAF8F4] font-label text-[13px] font-medium text-[#1E2420] hover:bg-[#ECE8DE] transition cursor-pointer"
                      >
                        <MessageSquare className="w-4 h-4 text-[#245B45]" />
                        <span>Handover Chat</span>
                      </button>
                    </div>

                    {isExpanded && (
                      <div className="mt-3 p-4 rounded-xl bg-[#F3F0EA] border border-[#DDD7CB] space-y-2 text-[13px]">
                        <div>
                          <span className="text-[#545D57] block text-[11px] uppercase tracking-wider font-medium">
                            Your Security Answer
                          </span>
                          <span className="text-[#1E2420] font-medium">
                            {claim.secretVerificationAnswer}
                          </span>
                        </div>
                        {claim.proofDetails && (
                          <div>
                            <span className="text-[#545D57] block text-[11px] uppercase tracking-wider font-medium">
                              Additional Details Provided
                            </span>
                            <span className="text-[#3F4742]">{claim.proofDetails}</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {/* Pickup Slip Modal */}
      {activePassClaim && (
        <div
          onClick={() => setActivePassClaim(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1E2420]/40 backdrop-blur-xs modal-backdrop-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-sm rounded-2xl bg-[#FAF8F4] border border-[#DDD7CB] p-6 shadow-xl space-y-4 modal-panel-in"
          >
            <button
              type="button"
              onClick={() => setActivePassClaim(null)}
              aria-label="Close slip"
              className="absolute top-4 right-4 w-8 h-8 rounded-full border border-[#DDD7CB] text-[#3F4742] hover:text-[#1E2420] hover:bg-[#ECE8DE] flex items-center justify-center transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="space-y-1">
              <span className="text-[11px] font-medium text-[#245B45] uppercase tracking-wider">
                Authorized Collection
              </span>
              <h3 className="font-headline text-[22px] font-semibold text-[#1E2420]">
                Item Pickup Slip
              </h3>
              <p className="text-[13px] text-[#3F4742]">
                Show this slip at the desk to collect your item.
              </p>
            </div>

            <div className="rounded-xl bg-[#F3F0EA] border border-[#DDD7CB] p-4 space-y-3 text-[13px]">
              <div>
                <span className="text-[11px] text-[#545D57] uppercase tracking-wider block">
                  Item
                </span>
                <span className="font-semibold text-[#1E2420] text-[15px] block">
                  {typeof activePassClaim.itemId === "object"
                    ? activePassClaim.itemId?.title
                    : "Item"}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="text-[11px] text-[#545D57] uppercase tracking-wider block">
                    Claimant
                  </span>
                  <span className="font-medium text-[#1E2420] block truncate">{user?.name}</span>
                </div>
                <div>
                  <span className="text-[11px] text-[#545D57] uppercase tracking-wider block">
                    Claim ID
                  </span>
                  <span className="font-mono text-[#245B45] font-semibold block tabular-nums">
                    #{activePassClaim._id.slice(-6).toUpperCase()}
                  </span>
                </div>
              </div>

              <div className="p-3 rounded-lg bg-[#E2F0E4]/50 border border-[#245B45]/20 space-y-1">
                <span className="font-semibold text-[#0B2B1D] flex items-center gap-1.5 text-[12px]">
                  <Building2 className="w-3.5 h-3.5 text-[#245B45]" />
                  Pickup Desk
                </span>
                <p className="text-[12px] text-[#3F4742]">
                  Sylhet Lost &amp; Found Desk (Please bring a valid photo ID)
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 py-2 rounded-lg bg-[#FAF8F4] hover:bg-[#ECE8DE] text-[#1E2420] font-label text-[13px] font-medium border border-[#DDD7CB] transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4 text-[#245B45]" />
                <span>Print</span>
              </button>
              <button
                type="button"
                onClick={() => setActivePassClaim(null)}
                className="flex-1 py-2 rounded-lg bg-[#245B45] hover:bg-[#1E2420] text-[#F5F2EB] font-label text-[13px] font-medium transition cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        defaultTab={authModalTab}
      />

      <AnonymousChatModal
        isOpen={!!chatClaim}
        onClose={() => setChatClaim(null)}
        claimId={chatClaim ? chatClaim._id || (chatClaim as unknown as { id: string }).id : ""}
        itemTitle={
          chatClaim && typeof chatClaim.itemId === "object" && chatClaim.itemId
            ? (chatClaim.itemId as StoredItemReport).title
            : "Claimed Item"
        }
        token={token || ""}
        currentUserRole="student"
      />

      <Footer />
    </div>
  );
}
