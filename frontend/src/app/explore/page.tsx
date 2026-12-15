"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import MatchesModal from "../../components/MatchesModal";
import ClaimModal from "../../components/ClaimModal";
import AuthModal from "../../components/AuthModal";
import WeightsModal from "../../components/WeightsModal";
import { SAMPLE_CAMPUS_ITEMS } from "../../data/sampleItems";
import { StoredItemReport, CAMPUS_LOCATIONS, MatchCandidate, ItemCategory } from "../../types/item";
import { fetchItems, resolveImageUrl } from "../../services/api";
import SafeItemImage from "../../components/SafeItemImage";
import {
  Search,
  MapPin,
  Clock,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  Map as MapIcon,
  SlidersHorizontal,
  ChevronRight,
  Compass,
} from "lucide-react";

const CATEGORIES = [
  { id: "all", label: "All Categories" },
  { id: "electronics", label: "Electronics" },
  { id: "bags_wallets", label: "Wallets & Bags" },
  { id: "id_cards", label: "NID & Cards" },
  { id: "keys", label: "Keys" },
  { id: "books_notes", label: "Documents & Books" },
  { id: "bottles_accessories", label: "Accessories" },
  { id: "clothing", label: "Clothing" },
];

export default function ExplorePage() {
  const [items, setItems] = useState<StoredItemReport[]>(SAMPLE_CAMPUS_ITEMS);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [reportType, setReportType] = useState<"all" | "lost" | "found">("all");
  const [selectedLocation, setSelectedLocation] = useState("all");

  const ITEMS_PER_PAGE = 9;
  const [currentPage, setCurrentPage] = useState(1);

  const filterKey = `${searchQuery}|${selectedCategory}|${reportType}|${selectedLocation}`;
  const [prevFilterKey, setPrevFilterKey] = useState(filterKey);
  if (filterKey !== prevFilterKey) {
    setPrevFilterKey(filterKey);
    setCurrentPage(1);
  }

  const [selectedLostItem, setSelectedLostItem] = useState<StoredItemReport | null>(null);
  const [claimItem, setClaimItem] = useState<StoredItemReport | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<"login" | "register">("login");
  const [isWeightsOpen, setIsWeightsOpen] = useState(false);

  const loadItems = useCallback(async () => {
    try {
      const data = await fetchItems();
      if (data && data.length > 0) {
        setItems(data);
      }
    } catch {
      // Keep preloaded sample items when offline or cancelled
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchItems(undefined, { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted && data && data.length > 0) {
          setItems(data);
        }
      })
      .catch(() => {});

    return () => {
      controller.abort();
    };
  }, []);

  const getLocationName = (locationIdOrName?: string) => {
    if (!locationIdOrName) return "";
    return (
      CAMPUS_LOCATIONS.find((l) => l.id === locationIdOrName)?.name ||
      locationIdOrName
    );
  };

  const filteredItems = items.filter((item) => {
    const rawUrl =
      (item.imageUrls && item.imageUrls.length > 0 && item.imageUrls[0]) ||
      (item.images && item.images.length > 0 && item.images[0].previewUrl) ||
      null;
    if (!rawUrl || typeof rawUrl !== "string" || rawUrl.trim() === "") return false;

    const itemType = (item.type || item.reportType || "lost").toLowerCase();
    if (reportType !== "all" && itemType !== reportType) return false;

    if (selectedCategory !== "all" && item.category !== selectedCategory) return false;

    const locZone = item.location?.campusZone || getLocationName(item.campusLocation) || "";
    const locSpot = item.location?.specificLocation || item.specificLocation || "";
    const itemCampusId = item.campusLocation || "";

    if (
      selectedLocation !== "all" &&
      itemCampusId !== selectedLocation &&
      !locZone.toLowerCase().includes(selectedLocation.toLowerCase())
    ) {
      return false;
    }

    if (searchQuery.trim() !== "") {
      const q = searchQuery.toLowerCase().trim();
      const matches =
        (item.title && item.title.toLowerCase().includes(q)) ||
        (item.description && item.description.toLowerCase().includes(q)) ||
        (item.brand && item.brand.toLowerCase().includes(q)) ||
        (item.primaryColor && item.primaryColor.toLowerCase().includes(q)) ||
        locZone.toLowerCase().includes(q) ||
        locSpot.toLowerCase().includes(q);
      if (!matches) return false;
    }

    return true;
  });

  const totalPages = Math.ceil(filteredItems.length / ITEMS_PER_PAGE) || 1;
  const paginatedItems = filteredItems.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const resetFilters = () => {
    setSearchQuery("");
    setSelectedCategory("all");
    setReportType("all");
    setSelectedLocation("all");
  };

  const hasActiveFilters =
    searchQuery !== "" ||
    selectedCategory !== "all" ||
    reportType !== "all" ||
    selectedLocation !== "all";

  return (
    <div className="min-h-screen flex flex-col bg-[#101311] text-[#F3F4EF]">
      <Navbar
        onOpenWeights={() => setIsWeightsOpen(true)}
        onOpenAuth={(tab) => {
          setAuthModalTab(tab);
          setAuthModalOpen(true);
        }}
      />

      {/* Page Header */}
      <div className="border-b border-[#252E27] bg-[#101311] py-7 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs text-[#6D7870]">
              <Link href="/" className="hover:text-[#F3F4EF] transition-colors">
                Home
              </Link>
              <ChevronRight className="w-3.5 h-3.5" />
              <span className="text-[#45B58A] font-medium">Explore</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F3F4EF]">
              Sylhet Lost &amp; Found Explorer
            </h1>
            <p className="text-xs sm:text-sm text-[#9AA49C] max-w-2xl">
              Browse and filter community reports across Sylhet hubs, universities, and transit points.{" "}
              <span className="text-[#F3F4EF] font-medium tabular-nums">
                ({filteredItems.length} reports)
              </span>
            </p>
          </div>

          <Link
            href="/map"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#161B18] hover:bg-[#1C231E] text-[#F3F4EF] border border-[#252E27] text-xs font-medium transition-colors self-start md:self-auto"
          >
            <MapIcon className="w-3.5 h-3.5 text-[#45B58A]" />
            <span>Map View</span>
            <ArrowRight className="w-3.5 h-3.5 text-[#6D7870]" />
          </Link>
        </div>
      </div>

      {/* Main Workspace */}
      <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-7">
          {/* Sidebar Filters */}
          <aside className="lg:col-span-1">
            <div className="p-5 rounded-2xl bg-[#161B18] border border-[#252E27] space-y-5 lg:sticky lg:top-20">
              <div className="flex items-center justify-between pb-3 border-b border-[#222A24]">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#F3F4EF] flex items-center gap-1.5">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-[#45B58A]" />
                  Filters
                </span>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="text-xs font-medium text-[#45B58A] hover:underline cursor-pointer"
                  >
                    Reset
                  </button>
                )}
              </div>

              {/* Search */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#9AA49C] block">Keyword</label>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[#6D7870] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Title, brand, color..."
                    className="w-full pl-8 pr-3 py-2 rounded-lg bg-[#101311] border border-[#252E27] text-xs text-[#F3F4EF] placeholder-[#6D7870] linear-input-focus"
                  />
                </div>
              </div>

              {/* Report Type */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#9AA49C] block">Report Type</label>
                <div className="grid grid-cols-3 gap-1 p-1 bg-[#101311] rounded-lg border border-[#252E27]">
                  {(["all", "lost", "found"] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setReportType(t)}
                      className={`py-1.5 rounded-md text-xs font-medium capitalize transition-colors cursor-pointer ${
                        reportType === t
                          ? t === "found"
                            ? "bg-[#45B58A] text-[#0D120F] font-semibold"
                            : t === "lost"
                            ? "bg-amber-500/15 text-amber-300"
                            : "bg-[#1C231E] text-[#F3F4EF]"
                          : "text-[#9AA49C] hover:text-[#F3F4EF]"
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              {/* Category */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#9AA49C] block">Category</label>
                <div className="space-y-1 max-h-60 overflow-y-auto pr-1">
                  {CATEGORIES.map((cat) => {
                    const count =
                      cat.id === "all"
                        ? items.length
                        : items.filter((i) => i.category === cat.id).length;
                    const isSelected = selectedCategory === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setSelectedCategory(cat.id)}
                        className={`w-full flex items-center justify-between px-3 py-1.5 rounded-lg text-xs transition-colors cursor-pointer tabular-nums ${
                          isSelected
                            ? "bg-[#45B58A] text-[#0D120F] font-semibold"
                            : "text-[#9AA49C] hover:bg-[#1C231E] hover:text-[#F3F4EF]"
                        }`}
                      >
                        <span className="truncate">{cat.label}</span>
                        <span className={`text-[11px] ${isSelected ? "text-[#0D120F]/75" : "text-[#6D7870]"}`}>
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Sylhet Location */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#9AA49C] block">Sylhet Zone</label>
                <select
                  value={selectedLocation}
                  onChange={(e) => setSelectedLocation(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#101311] border border-[#252E27] text-xs text-[#F3F4EF] linear-input-focus cursor-pointer"
                >
                  <option value="all">All Locations in Sylhet</option>
                  {CAMPUS_LOCATIONS.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </aside>

          {/* Main Grid */}
          <main className="lg:col-span-3 space-y-5">
            <div className="pb-3 border-b border-[#252E27] flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-[#9AA49C] tabular-nums">
                Showing{" "}
                <strong className="text-[#F3F4EF]">
                  {filteredItems.length === 0
                    ? 0
                    : `${(currentPage - 1) * ITEMS_PER_PAGE + 1}–${Math.min(
                        currentPage * ITEMS_PER_PAGE,
                        filteredItems.length
                      )}`}
                </strong>{" "}
                of <strong className="text-[#F3F4EF]">{filteredItems.length}</strong> results
              </div>

              {hasActiveFilters && (
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#9AA49C]">
                  {reportType !== "all" && (
                    <span className="capitalize">Type: <strong className="text-[#F3F4EF]">{reportType}</strong></span>
                  )}
                  {selectedCategory !== "all" && (
                    <span className="capitalize">Category: <strong className="text-[#F3F4EF]">{selectedCategory.replace("_", " ")}</strong></span>
                  )}
                  {searchQuery && (
                    <span>Query: <strong className="text-[#45B58A]">&quot;{searchQuery}&quot;</strong></span>
                  )}
                </div>
              )}
            </div>

            {filteredItems.length === 0 ? (
              <div className="p-12 text-center rounded-2xl bg-[#161B18] border border-[#252E27] space-y-4">
                <div className="w-12 h-12 mx-auto rounded-xl bg-[#101311] border border-[#252E27] flex items-center justify-center text-[#45B58A]">
                  <Search className="w-5 h-5" />
                </div>
                <div className="space-y-1 max-w-md mx-auto">
                  <h3 className="font-display text-lg font-semibold text-[#F3F4EF]">
                    No matching reports in Sylhet
                  </h3>
                  <p className="text-xs text-[#9AA49C] leading-relaxed">
                    {searchQuery
                      ? `No active reports match "${searchQuery}". Try different keywords or broaden your filters.`
                      : "No reports match the selected category and location filters."}
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="px-4 py-2 rounded-lg bg-[#1C231E] hover:bg-[#252E27] text-[#F3F4EF] font-medium text-xs border border-[#252E27] transition-colors cursor-pointer"
                  >
                    Clear Filters
                  </button>
                  <Link
                    href="/#report-lost"
                    className="px-4 py-2 rounded-lg bg-[#45B58A] hover:bg-[#4EC497] text-[#0D120F] font-semibold text-xs transition-colors"
                  >
                    Post Lost Report
                  </Link>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                {paginatedItems.map((item) => {
                  const isLost = (item.type || item.reportType) === "lost";
                  const rawUrl =
                    (item.imageUrls && item.imageUrls.length > 0 && item.imageUrls[0]) ||
                    (item.images && item.images.length > 0 && item.images[0].previewUrl) ||
                    null;
                  const imageUrl = resolveImageUrl(rawUrl);
                  const campusZone =
                    item.location?.campusZone || getLocationName(item.campusLocation);
                  const displayId = item._id || item.id;

                  const rawBrand = item.brand?.trim() || "";
                  const hasValidBrand = rawBrand && !/^none$/i.test(rawBrand);
                  const rawColor = item.primaryColor?.trim() || "";
                  const hasValidColor = rawColor && !/^none$/i.test(rawColor);
                  const itemSubtitle =
                    [hasValidBrand ? rawBrand : null, hasValidColor ? rawColor : null]
                      .filter(Boolean)
                      .join(" · ") || (item.category || "General").replace("_", " ");

                  return (
                    <article
                      key={displayId}
                      className="group rounded-2xl border border-[#252E27] bg-[#161B18] hover:border-[#38473C] transition-colors overflow-hidden flex flex-col justify-between"
                    >
                      <div>
                        <div className="relative h-48 bg-[#101311] overflow-hidden flex items-center justify-center">
                          <SafeItemImage
                            src={imageUrl}
                            alt={item.title}
                            eager={true}
                            className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                            fallback={
                              <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-[#121613]">
                                <Compass className="w-7 h-7 text-[#45B58A]" />
                                <span className="text-[11px] font-medium text-[#6D7870]">
                                  No Image
                                </span>
                              </div>
                            }
                          />

                          <div className="absolute top-3 left-3 z-10">
                            <span
                              className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-semibold ${
                                isLost
                                  ? "bg-[#101311]/85 text-amber-300 border border-amber-500/35"
                                  : "bg-[#101311]/85 text-[#45B58A] border border-[#45B58A]/40"
                              }`}
                            >
                              {isLost ? "Lost" : "Found"}
                            </span>
                          </div>
                        </div>

                        <div className="p-4 space-y-1">
                          <h3 className="font-display font-semibold text-[15px] text-[#F3F4EF] line-clamp-1 group-hover:text-[#45B58A] transition-colors">
                            {item.title}
                          </h3>
                          <p className="text-xs text-[#9AA49C] line-clamp-1">
                            {itemSubtitle}
                          </p>
                        </div>
                      </div>

                      <div className="px-4 pb-4 space-y-3">
                        <div className="pt-3 border-t border-[#222A24] flex items-center justify-between text-xs text-[#9AA49C]">
                          <div className="flex items-center gap-1.5 truncate max-w-[65%]">
                            <MapPin className="w-3.5 h-3.5 text-[#6D7870] shrink-0" />
                            <span className="truncate">{campusZone || "Sylhet"}</span>
                          </div>
                          <div className="flex items-center gap-1 text-[11px] text-[#6D7870] shrink-0 tabular-nums">
                            <Clock className="w-3 h-3" />
                            <span>
                              {item.dateTime
                                ? String(item.dateTime).replace("T", " ").slice(5, 16)
                                : "Recent"}
                            </span>
                          </div>
                        </div>

                        <div className="pt-2.5 border-t border-[#222A24]">
                          {isLost ? (
                            <button
                              type="button"
                              onClick={() => setSelectedLostItem(item)}
                              className="w-full flex items-center justify-between text-xs font-medium text-[#F3F4EF] hover:text-[#45B58A] transition-colors cursor-pointer"
                            >
                              <span className="inline-flex items-center gap-1.5">
                                <Sparkles className="w-3.5 h-3.5 text-[#45B58A]" />
                                Check AI Matches
                              </span>
                              <ArrowRight className="w-3.5 h-3.5 text-[#6D7870]" />
                            </button>
                          ) : item.status === "claimed" ? (
                            <div className="flex items-center gap-1.5 text-xs font-medium text-[#6D7870]">
                              <CheckCircle2 className="w-3.5 h-3.5 text-[#45B58A]" />
                              <span>Claimed &amp; Verified</span>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setClaimItem(item)}
                              className="w-full flex items-center justify-between text-xs font-semibold text-[#45B58A] hover:text-[#62CCA3] transition-colors cursor-pointer"
                            >
                              <span className="inline-flex items-center gap-1.5">
                                <ShieldCheck className="w-3.5 h-3.5" />
                                Claim This Item
                              </span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {totalPages > 1 && (
              <div className="pt-6 border-t border-[#252E27] flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                  disabled={currentPage === 1}
                  className="px-3.5 py-2 rounded-lg bg-[#161B18] border border-[#252E27] text-xs font-medium text-[#F3F4EF] hover:bg-[#1C231E] transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  &larr; Previous
                </button>

                <div className="flex items-center gap-1 tabular-nums">
                  {Array.from({ length: totalPages }).map((_, idx) => {
                    const pageNum = idx + 1;
                    return (
                      <button
                        key={pageNum}
                        type="button"
                        onClick={() => setCurrentPage(pageNum)}
                        className={`w-8 h-8 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                          currentPage === pageNum
                            ? "bg-[#45B58A] text-[#0D120F] font-semibold"
                            : "bg-[#161B18] text-[#9AA49C] hover:bg-[#1C231E] border border-[#252E27]"
                        }`}
                      >
                        {pageNum}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
                  disabled={currentPage === totalPages}
                  className="px-3.5 py-2 rounded-lg bg-[#161B18] border border-[#252E27] text-xs font-medium text-[#F3F4EF] hover:bg-[#1C231E] transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  Next &rarr;
                </button>
              </div>
            )}
          </main>
        </div>
      </div>

      <Footer onOpenWeights={() => setIsWeightsOpen(true)} />

      <MatchesModal
        lostItem={selectedLostItem}
        isOpen={Boolean(selectedLostItem)}
        onClose={() => setSelectedLostItem(null)}
        onClaimCandidate={(cand: MatchCandidate) => {
          const existing = items.find((i) => (i._id || i.id) === cand.itemId);
          setSelectedLostItem(null);
          if (existing) {
            setClaimItem(existing);
          } else {
            setClaimItem({
              id: cand.itemId,
              _id: cand.itemId,
              type: "found",
              reportType: "found",
              title: cand.title,
              category: (cand.category || "other") as ItemCategory,
              brand: cand.brand || "",
              primaryColor: cand.primaryColor || "Black",
              secondaryColor: "None",
              campusLocation: cand.campusZone || "syl_zinda",
              specificLocation: cand.specificLocation || "Sylhet Hub",
              dateTime: cand.dateTime,
              description: cand.explanation || cand.title,
              images: [],
              imageUrls: cand.imageUrls || [],
              createdAt: cand.dateTime,
              status: "active",
            });
          }
        }}
      />

      <ClaimModal
        item={claimItem}
        isOpen={Boolean(claimItem)}
        onClose={() => setClaimItem(null)}
        onClaimSubmitted={() => {
          setClaimItem(null);
          loadItems();
        }}
      />

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        defaultTab={authModalTab}
      />

      <WeightsModal
        isOpen={isWeightsOpen}
        onClose={() => setIsWeightsOpen(false)}
      />
    </div>
  );
}
