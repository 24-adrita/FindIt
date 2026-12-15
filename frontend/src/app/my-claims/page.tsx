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
  Download,
  X,
  Building2,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import AuthModal from "../../components/AuthModal";
import { useAuth } from "../../context/AuthContext";
import { fetchMyClaims, resolveImageUrl } from "../../services/api";
import SafeItemImage from "../../components/SafeItemImage";
import { Claim, StoredItemReport, CAMPUS_LOCATIONS } from "../../types/item";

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
  const [slipNotice, setSlipNotice] = useState<string | null>(null);
  const [expandedClaims, setExpandedClaims] = useState<{ [id: string]: boolean }>({});

  const toggleDetails = (id: string) => {
    setExpandedClaims((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const downloadPickupSlipPng = useCallback(
    (claim: Claim) => {
      const itemObj =
        typeof claim.itemId === "object" && claim.itemId ? (claim.itemId as StoredItemReport) : null;
      const claimShortId = `#${claim._id.slice(-6).toUpperCase()}`;
      const itemTitle = itemObj?.title || "Recovered Item";
      const zoneId = itemObj?.location?.campusZone || itemObj?.campusLocation || "";
      const specific = itemObj?.location?.specificLocation || itemObj?.specificLocation || "";
      const matchedZone = CAMPUS_LOCATIONS.find((l) => l.id === zoneId)?.name?.split(" (")[0] || zoneId;
      const locationStr = [specific, matchedZone].filter(Boolean).join(", ") || "Sylhet Lost & Found Desk";

      const canvas = document.createElement("canvas");
      canvas.width = 900;
      canvas.height = 620;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.strokeStyle = "#1E293B";
      ctx.lineWidth = 3;
      ctx.strokeRect(24, 24, canvas.width - 48, canvas.height - 48);

      ctx.fillStyle = "#101311";
      ctx.fillRect(24, 24, canvas.width - 48, 96);

      ctx.fillStyle = "#45B58A";
      ctx.font = "bold 14px sans-serif";
      ctx.fillText("FINDIT • SYLHET METROPOLITAN NETWORK", 52, 58);

      ctx.fillStyle = "#FFFFFF";
      ctx.font = "bold 28px sans-serif";
      ctx.fillText("AUTHORIZED ITEM PICKUP SLIP", 52, 95);

      ctx.fillStyle = "#45B58A";
      ctx.font = "bold 20px monospace";
      ctx.textAlign = "right";
      ctx.fillText(claimShortId, canvas.width - 52, 82);
      ctx.textAlign = "left";

      let y = 165;
      const drawField = (label: string, value: string, maxWidth = 780) => {
        ctx.fillStyle = "#64748B";
        ctx.font = "bold 12px sans-serif";
        ctx.fillText(label.toUpperCase(), 52, y);
        y += 24;
        ctx.fillStyle = "#0F172A";
        ctx.font = "bold 18px sans-serif";
        const words = value.split(" ");
        let line = "";
        for (const w of words) {
          const test = line ? `${line} ${w}` : w;
          if (ctx.measureText(test).width > maxWidth) {
            ctx.fillText(line, 52, y);
            y += 24;
            line = w;
          } else {
            line = test;
          }
        }
        if (line) {
          ctx.fillText(line, 52, y);
          y += 32;
        }
      };

      drawField("Approved Item", itemTitle);
      drawField("Claimant", `${user?.name || "Verified Citizen"}${user?.email ? ` (${user.email})` : ""}`);
      drawField("Pickup Hub / Location", locationStr);
      drawField(
        "Pickup Desk & Requirements",
        "Lost & Found Office — Bring a valid Photo ID or National ID (NID) + this Claim ID."
      );
      if (claim.reviewNotes) {
        drawField("Staff Instructions", claim.reviewNotes);
      }

      ctx.strokeStyle = "#CBD5E1";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(52, canvas.height - 68);
      ctx.lineTo(canvas.width - 52, canvas.height - 68);
      ctx.stroke();

      ctx.fillStyle = "#475569";
      ctx.font = "13px sans-serif";
      ctx.fillText(
        `Status: APPROVED FOR RELEASE   •   Generated: ${new Date().toLocaleString()}`,
        52,
        canvas.height - 42
      );

      const url = canvas.toDataURL("image/png");
      const link = document.createElement("a");
      link.href = url;
      link.download = `findit-pickup-slip-${claim._id.slice(-6).toLowerCase()}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    },
    [user]
  );

  const handlePrintSlip = useCallback(
    (claim: Claim) => {
      setSlipNotice(null);
      let printDialogOpened = false;
      const onBeforePrint = () => {
        printDialogOpened = true;
      };
      window.addEventListener("beforeprint", onBeforePrint, { once: true });

      try {
        window.print();
      } catch {}

      setTimeout(() => {
        window.removeEventListener("beforeprint", onBeforePrint);
        if (!printDialogOpened) {
          downloadPickupSlipPng(claim);
          setSlipNotice(
            "Embedded preview restricts browser print dialogs — your Pickup Slip PNG has been downloaded automatically."
          );
        }
      }, 200);
    },
    [downloadPickupSlipPng]
  );

  const loadClaims = useCallback(async () => {
    if (!token) return;

    setIsFetchingClaims(true);
    setError(null);
    try {
      const data = await fetchMyClaims(token);
      setClaims(data);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Could not load claims. Please try again.";
      setError(message);
    } finally {
      setIsFetchingClaims(false);
    }
  }, [token]);

  useEffect(() => {
    let isMounted = true;
    if (!authLoading && token) {
      fetchMyClaims(token)
        .then((data) => {
          if (isMounted) setClaims(data);
        })
        .catch((err: unknown) => {
          if (isMounted) {
            const message =
              err instanceof Error
                ? err.message
                : "Could not load claims. Please try again.";
            setError(message);
          }
        });
    }

    return () => {
      isMounted = false;
    };
  }, [authLoading, token]);

  const getLocationText = (item: StoredItemReport) => {
    const zoneId = item.location?.campusZone || item.campusLocation || "";
    const specific = item.location?.specificLocation || item.specificLocation || "";
    const matched = CAMPUS_LOCATIONS.find((l) => l.id === zoneId);
    const zoneName = matched ? matched.name.split(" (")[0] : zoneId;

    if (specific && zoneName) return `${specific}, ${zoneName}`;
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
        const item = typeof claim.itemId === "object" && claim.itemId ? (claim.itemId as StoredItemReport) : null;
        const titleMatch = item?.title?.toLowerCase().includes(q);
        const categoryMatch = item?.category?.toLowerCase().includes(q);
        if (!titleMatch && !categoryMatch) return false;
      }
      return true;
    });
  }, [claims, filterStatus, searchQuery]);

  return (
    <div className="min-h-screen flex flex-col bg-[#101311] text-[#F3F4EF]">
      <Navbar
        onOpenAuth={(tab) => {
          setAuthModalTab(tab);
          setAuthModalOpen(true);
        }}
      />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs text-[#9AA49C] hover:text-[#45B58A] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </Link>

          {user && (
            <button
              type="button"
              onClick={loadClaims}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#252E27] bg-[#161B18] hover:bg-[#1C231E] text-xs text-[#F3F4EF] transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-[#45B58A] ${isLoading ? "animate-spin" : ""}`} />
              <span>Refresh</span>
            </button>
          )}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#252E27]">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F3F4EF] tracking-tight">
              My Claims
            </h1>
            <p className="text-xs sm:text-sm text-[#9AA49C] mt-1">
              Track ownership reviews and download pickup slips for approved items.
            </p>
          </div>

          {user && (
            <p className="text-xs text-[#9AA49C]">
              Signed in as <strong className="text-[#F3F4EF] font-medium">{user.name}</strong>
            </p>
          )}
        </div>

        {user && claims.length > 0 && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5 tabular-nums">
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
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5 ${
                      isActive
                        ? "bg-[#45B58A] text-[#0D120F] font-semibold"
                        : "bg-[#161B18] text-[#9AA49C] hover:text-[#F3F4EF] border border-[#252E27]"
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span className={`text-[11px] ${isActive ? "text-[#0D120F]/75" : "text-[#6D7870]"}`}>
                      ({tab.count})
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="relative sm:w-56">
              <Search className="w-3.5 h-3.5 text-[#6D7870] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by item title..."
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#161B18] border border-[#252E27] rounded-lg text-[#F3F4EF] placeholder-[#6D7870] linear-input-focus"
              />
            </div>
          </div>
        )}

        {authLoading ? (
          <div className="rounded-2xl bg-[#161B18] border border-[#252E27] p-12 text-center text-xs text-[#9AA49C]">
            <RefreshCw className="w-5 h-5 animate-spin text-[#45B58A] mx-auto mb-2" />
            Loading your account...
          </div>
        ) : !user ? (
          <div className="rounded-2xl bg-[#161B18] border border-[#252E27] p-10 text-center space-y-3 max-w-sm mx-auto">
            <LogIn className="w-7 h-7 text-[#45B58A] mx-auto" />
            <h2 className="font-display text-base font-semibold text-[#F3F4EF]">Sign in required</h2>
            <p className="text-xs text-[#9AA49C]">Sign in to track and manage your submitted claims.</p>
            <button
              type="button"
              onClick={() => {
                setAuthModalTab("login");
                setAuthModalOpen(true);
              }}
              className="px-4 py-2 rounded-lg bg-[#45B58A] hover:bg-[#4EC497] text-[#0D120F] font-semibold text-xs cursor-pointer"
            >
              Sign In
            </button>
          </div>
        ) : error ? (
          <div className="p-3.5 rounded-xl bg-rose-950/30 border border-rose-900/50 text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{error}</span>
          </div>
        ) : isLoading ? (
          <div className="rounded-2xl bg-[#161B18] border border-[#252E27] p-12 text-center text-xs text-[#9AA49C]">
            <RefreshCw className="w-5 h-5 animate-spin text-[#45B58A] mx-auto mb-2" />
            Loading claims...
          </div>
        ) : claims.length === 0 ? (
          <div className="rounded-2xl bg-[#161B18] border border-[#252E27] p-10 text-center space-y-3">
            <h3 className="font-display text-sm font-semibold text-[#F3F4EF]">No claims submitted yet</h3>
            <p className="text-xs text-[#9AA49C] max-w-xs mx-auto">
              When you spot your belonging in the lost &amp; found feed, submit a claim to verify ownership.
            </p>
            <Link
              href="/explore"
              className="inline-block px-4 py-2 rounded-lg bg-[#45B58A] hover:bg-[#4EC497] text-[#0D120F] font-semibold text-xs"
            >
              Browse Items
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredClaims.map((claim) => {
              const claimId = claim._id || (claim as unknown as { id: string }).id;
              const item =
                typeof claim.itemId === "object" && claim.itemId ? (claim.itemId as StoredItemReport) : null;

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
                  className="rounded-2xl bg-[#161B18] border border-[#252E27] p-5 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5">
                      <div className="w-16 h-16 rounded-xl overflow-hidden bg-[#101311] border border-[#252E27] shrink-0">
                        <SafeItemImage
                          src={imageUrl}
                          alt={item?.title || "Item"}
                          className="w-full h-full object-cover"
                          fallback={
                            <div className="w-full h-full flex items-center justify-center">
                              <Tag className="w-5 h-5 text-[#45B58A]" />
                            </div>
                          }
                        />
                      </div>

                      <div className="space-y-1">
                        <span className="text-[11px] font-mono text-[#6D7870] tabular-nums">
                          Claim #{claimId.slice(-6).toUpperCase()} &middot; Filed {formatDate(claim.createdAt)}
                        </span>
                        <h3 className="font-display text-base font-semibold text-[#F3F4EF] leading-snug">
                          {item?.title || "Claimed Item"}
                        </h3>
                        {item && (
                          <p className="text-xs text-[#9AA49C] flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-[#6D7870] shrink-0" />
                            <span>{getLocationText(item)}</span>
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="self-start sm:self-auto">
                      {isApproved && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#45B58A]/12 text-[#45B58A] text-xs font-semibold border border-[#45B58A]/30">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Approved</span>
                        </span>
                      )}
                      {isPending && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-500/12 text-amber-300 text-xs font-semibold border border-amber-500/30">
                          <Clock className="w-3.5 h-3.5" />
                          <span>Under Review</span>
                        </span>
                      )}
                      {isRejected && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-rose-500/12 text-rose-300 text-xs font-semibold border border-rose-500/30">
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Declined</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {isApproved && (
                    <div className="rounded-xl bg-[#101311] border border-[#45B58A]/30 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                      <div className="space-y-0.5">
                        <h4 className="font-semibold text-[#45B58A]">Ready for Collection</h4>
                        <p className="text-[#9AA49C]">
                          Ownership verified. Bring a photo ID or NID to the Lost &amp; Found desk.
                        </p>
                        {claim.reviewNotes && (
                          <p className="text-[11px] text-[#B6C0B8] pt-1">
                            Staff note: &ldquo;{claim.reviewNotes}&rdquo;
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setSlipNotice(null);
                          setActivePassClaim(claim);
                        }}
                        className="px-3.5 py-2 rounded-lg bg-[#45B58A] hover:bg-[#4EC497] text-[#0D120F] font-semibold text-xs transition-colors cursor-pointer shrink-0 self-start sm:self-auto"
                      >
                        View Pickup Slip
                      </button>
                    </div>
                  )}

                  {isPending && (
                    <div className="rounded-xl bg-[#101311] border border-[#252E27] p-3 text-xs text-[#9AA49C]">
                      <span className="font-semibold text-amber-300 block mb-0.5">Review in Progress</span>
                      An administrator is comparing your verification details against the item record.
                    </div>
                  )}

                  {isRejected && (
                    <div className="rounded-xl bg-[#101311] border border-rose-900/40 p-3 text-xs text-[#9AA49C]">
                      <span className="font-semibold text-rose-300 block mb-0.5">Claim Declined</span>
                      The details provided did not match the item record.
                      {claim.reviewNotes && (
                        <p className="text-rose-200/90 mt-1">&ldquo;{claim.reviewNotes}&rdquo;</p>
                      )}
                    </div>
                  )}

                  <div className="pt-2.5 border-t border-[#222A24]">
                    <button
                      type="button"
                      onClick={() => toggleDetails(claimId)}
                      className="text-xs text-[#9AA49C] hover:text-[#F3F4EF] transition-colors flex items-center gap-1 cursor-pointer font-medium"
                    >
                      <span>{isExpanded ? "Hide submitted details" : "View submitted details"}</span>
                      {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>

                    {isExpanded && (
                      <div className="mt-2.5 p-3 rounded-xl bg-[#101311] border border-[#252E27] space-y-2 text-xs">
                        <div>
                          <span className="text-[#6D7870] block text-[11px]">Security Answer</span>
                          <span className="text-[#F3F4EF] font-medium">{claim.secretVerificationAnswer}</span>
                        </div>
                        {claim.proofDetails && (
                          <div>
                            <span className="text-[#6D7870] block text-[11px]">Additional Proof</span>
                            <span className="text-[#9AA49C]">{claim.proofDetails}</span>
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 linear-modal-backdrop">
          <div className="relative w-full max-w-sm rounded-2xl bg-[#161B18] border border-[#252E27] p-5 linear-modal-container space-y-4">
            <button
              type="button"
              onClick={() => {
                setSlipNotice(null);
                setActivePassClaim(null);
              }}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-[#9AA49C] hover:text-[#F3F4EF] hover:bg-[#1C231E] transition-colors cursor-pointer print:hidden"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="space-y-0.5">
              <span className="text-[11px] font-semibold text-[#45B58A] uppercase tracking-wider">
                Authorized Collection
              </span>
              <h3 className="font-display text-lg font-bold text-[#F3F4EF]">Item Pickup Slip</h3>
              <p className="text-xs text-[#9AA49C]">
                Present this slip at the collection desk to receive your item.
              </p>
            </div>

            <div className="rounded-xl bg-[#101311] border border-[#252E27] p-3.5 space-y-3 text-xs">
              <div>
                <span className="text-[10px] text-[#6D7870] uppercase block">Item</span>
                <span className="font-semibold text-[#F3F4EF] text-sm block">
                  {typeof activePassClaim.itemId === "object" ? activePassClaim.itemId?.title : "Item"}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-[10px] text-[#6D7870] uppercase block">Claimant</span>
                  <span className="font-medium text-[#F3F4EF] block truncate">{user?.name}</span>
                </div>
                <div>
                  <span className="text-[10px] text-[#6D7870] uppercase block">Claim ID</span>
                  <span className="font-mono text-[#45B58A] font-semibold block tabular-nums">
                    #{activePassClaim._id.slice(-6).toUpperCase()}
                  </span>
                </div>
              </div>

              <div className="p-2.5 rounded-lg bg-[#161B18] border border-[#252E27] space-y-0.5">
                <span className="font-medium text-[#F3F4EF] flex items-center gap-1.5 text-xs">
                  <Building2 className="w-3.5 h-3.5 text-[#45B58A]" />
                  Pickup Desk
                </span>
                <p className="text-[11px] text-[#9AA49C]">
                  Lost &amp; Found Office (Bring a valid Photo ID or NID)
                </p>
              </div>
            </div>

            {slipNotice && (
              <div className="p-2.5 rounded-lg bg-[#101311] border border-[#45B58A]/40 text-[11px] text-[#45B58A] flex items-start gap-2 print:hidden">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>{slipNotice}</span>
              </div>
            )}

            <div className="flex items-center gap-2 print:hidden">
              <button
                type="button"
                onClick={() => {
                  downloadPickupSlipPng(activePassClaim);
                  setSlipNotice("Pickup Slip PNG downloaded.");
                }}
                className="flex-1 py-2 rounded-lg bg-[#1C231E] hover:bg-[#252E27] text-[#F3F4EF] font-medium text-xs border border-[#252E27] transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[#45B58A]" />
                <span>Save PNG</span>
              </button>
              <button
                type="button"
                onClick={() => handlePrintSlip(activePassClaim)}
                className="flex-1 py-2 rounded-lg bg-[#1C231E] hover:bg-[#252E27] text-[#F3F4EF] font-medium text-xs border border-[#252E27] transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5 text-[#45B58A]" />
                <span>Print</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSlipNotice(null);
                  setActivePassClaim(null);
                }}
                className="flex-1 py-2 rounded-lg bg-[#45B58A] hover:bg-[#4EC497] text-[#0D120F] font-semibold text-xs transition-colors cursor-pointer"
              >
                <span>Close</span>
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

      <Footer />
    </div>
  );
}
