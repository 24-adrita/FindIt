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
import { StoredItemReport, CAMPUS_LOCATIONS, formatSylhetLocation } from "../../types/item";
import { fetchItems, resolveImageUrl } from "../../services/api";
import SafeItemImage from "../../components/SafeItemImage";
import {
  Search,
  MapPin,
  Calendar,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  Map as MapIcon,
  SlidersHorizontal,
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
  { id: "other", label: "Other Items" },
];

export default function ExplorePage() {
  const [items, setItems] = useState<StoredItemReport[]>(SAMPLE_CAMPUS_ITEMS);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [reportType, setReportType] = useState<"all" | "lost" | "found">("all");
  const [selectedLocation, setSelectedLocation] = useState("all");

  // Pagination
  const ITEMS_PER_PAGE = 9;
  const [currentPage, setCurrentPage] = useState(1);

  const filterKey = `${searchQuery}|${selectedCategory}|${reportType}|${selectedLocation}`;
  const [prevFilterKey, setPrevFilterKey] = useState(filterKey);
  if (filterKey !== prevFilterKey) {
    setPrevFilterKey(filterKey);
    setCurrentPage(1);
  }

  // Modals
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
    } catch (err: unknown) {
      console.warn("Using sample items for explorer:", err);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    if (typeof window !== "undefined") {
      const qParam = new URLSearchParams(window.location.search).get("q");
      if (qParam) {
        window.setTimeout(() => {
          if (isMounted) setSearchQuery(qParam);
        }, 0);
      }
    }
    fetchItems()
      .then((data) => {
        if (isMounted && data && data.length > 0) {
          setItems(data);
        }
      })
      .catch((err: unknown) => {
        console.warn("Using sample items for explorer:", err);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const formatReportDate = (dateTimeVal?: string | Date) => {
    if (!dateTimeVal) return "Recent";
    try {
      const d = new Date(dateTimeVal);
      if (isNaN(d.getTime())) {
        return typeof dateTimeVal === "string" ? dateTimeVal.slice(0, 10) : "Recent";
      }
      return d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });
    } catch {
      return "Recent";
    }
  };

  const filteredItems = items.filter((item) => {
    const itemType = (item.type || item.reportType || "lost").toLowerCase();
    if (reportType !== "all" && itemType !== reportType) return false;

    if (selectedCategory !== "all" && item.category !== selectedCategory) return false;

    const rawZone = item.location?.campusZone || item.campusLocation || "";
    const locZone = formatSylhetLocation(rawZone);
    const locSpot = item.location?.specificLocation || item.specificLocation || "";
    const itemCampusId = item.campusLocation || "";

    if (
      selectedLocation !== "all" &&
      itemCampusId !== selectedLocation &&
      !rawZone.toLowerCase().includes(selectedLocation.toLowerCase()) &&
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
    <div className="min-h-screen flex flex-col bg-[#F3F0EA] text-[#1E2420] selection:bg-[#E2F0E4] selection:text-[#0B2B1D]">
      <Navbar
        onOpenWeights={() => setIsWeightsOpen(true)}
        onOpenAuth={(tab) => {
          setAuthModalTab(tab);
          setAuthModalOpen(true);
        }}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-6 lg:px-12 py-8 lg:py-12 flex flex-col gap-8 page-enter">
        {/* Page Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#DDD7CB]">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-2 font-label text-[12px] text-[#3F4742] uppercase tracking-wider">
              <Link href="/" className="hover:text-[#1E2420] transition-colors">
                Home
              </Link>
              <span>/</span>
              <span className="text-[#245B45] font-medium">Catalog Explorer</span>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-display text-[28px] leading-[34px] lg:text-[40px] lg:leading-[48px] font-semibold tracking-[-0.4px] text-[#1E2420]">
                Sylhet <span className="italic text-[#245B45]">Lost &amp; Found</span> Explorer
              </h1>
              <span className="px-3 py-1 rounded-full bg-[#E2F0E4] text-[#0B2B1D] font-label text-[12px] font-medium tabular-nums">
                {filteredItems.length} {filteredItems.length === 1 ? "Report" : "Reports"}
              </span>
            </div>

            <p className="font-body text-[14px] leading-[22px] text-[#3F4742]">
              Search and filter verified lost and found belongings reported across Sylhet.
            </p>
          </div>

          <Link
            href="/map"
            className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-lg bg-[#FAF8F4] text-[#1E2420] border border-[#DDD7CB] font-label text-[13px] font-medium hover:bg-[#ECE8DE] transition-colors duration-150 shrink-0 self-start md:self-auto"
          >
            <MapIcon className="w-4 h-4 text-[#245B45]" aria-hidden="true" />
            <span>Switch to Map View</span>
          </Link>
        </div>

        {/* Structured Sidebar + Catalog Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Filter Sidebar */}
          <aside className="lg:col-span-3 bg-[#ECE8DE] border border-[#DDD7CB] rounded-2xl p-6 flex flex-col gap-5 shadow-xs lg:sticky lg:top-24">
            <div className="flex items-center justify-between pb-3 border-b border-[#DDD7CB]">
              <span className="font-label text-[12px] uppercase tracking-wider text-[#1E2420] font-semibold flex items-center gap-1.5">
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#245B45]" aria-hidden="true" />
                Filters
              </span>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="font-label text-[12px] font-medium text-[#245B45] hover:underline cursor-pointer"
                >
                  Reset
                </button>
              )}
            </div>

            {/* Keyword Search */}
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-[13px] font-medium text-[#1E2420]">
                Keyword Search
              </span>
              <div className="relative flex items-center">
                <Search
                  className="w-4 h-4 text-[#3F4742] absolute left-3 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Title, brand, spot..."
                  className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#FAF8F4] border border-[#DDD7CB] text-[#1E2420] font-body text-[13px] placeholder:text-[#636C66] placeholder:opacity-100 focus:border-[#245B45] focus:ring-2 focus:ring-[#245B45]/15 focus:outline-none transition"
                />
              </div>
            </label>

            {/* Report Type */}
            <div className="flex flex-col gap-2">
              <span className="font-label text-[13px] font-medium text-[#1E2420]">
                Report Type
              </span>
              <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#F3F0EA] border border-[#DDD7CB]">
                {(["all", "lost", "found"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setReportType(t)}
                    className={`py-1.5 rounded-md font-label text-[12px] font-medium capitalize transition-colors cursor-pointer ${
                      reportType === t
                        ? "bg-[#FAF8F4] text-[#1E2420] shadow-xs"
                        : "text-[#3F4742] hover:text-[#1E2420]"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            {/* Category List */}
            <div className="flex flex-col gap-1.5">
              <span className="font-label text-[13px] font-medium text-[#1E2420] mb-0.5">
                Category
              </span>
              <div className="flex flex-col gap-1 max-h-72 overflow-y-auto pr-0.5">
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
                      className={`flex items-center justify-between px-3 py-2 rounded-lg font-label text-[13px] font-medium transition-colors cursor-pointer ${
                        isSelected
                          ? "bg-[#245B45] text-[#F5F2EB]"
                          : "text-[#3F4742] hover:bg-[#FAF8F4] hover:text-[#1E2420]"
                      }`}
                    >
                      <span className="truncate">{cat.label}</span>
                      <span
                        className={`tabular-nums text-[12px] ${
                          isSelected ? "text-[#F0EDE4]" : "text-[#545D57]"
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Sylhet Location / Zone */}
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-[13px] font-medium text-[#1E2420]">
                Sylhet Location / Zone
              </span>
              <select
                value={selectedLocation}
                onChange={(e) => setSelectedLocation(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#FAF8F4] border border-[#DDD7CB] text-[#1E2420] font-body text-[13px] focus:border-[#245B45] focus:ring-2 focus:ring-[#245B45]/15 focus:outline-none cursor-pointer"
              >
                <option value="all">All Locations in Sylhet</option>
                {CAMPUS_LOCATIONS.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {loc.name} ({loc.zone})
                  </option>
                ))}
              </select>
            </label>
          </aside>

          {/* Main Catalog Content */}
          <div className="lg:col-span-9 flex flex-col gap-6">
            {/* Toolbar */}
            <div className="bg-[#ECE8DE] border border-[#DDD7CB] rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <p className="font-body text-[13px] text-[#3F4742] tabular-nums">
                Showing{" "}
                <strong className="text-[#1E2420]">
                  {filteredItems.length === 0
                    ? 0
                    : `${(currentPage - 1) * ITEMS_PER_PAGE + 1}–${Math.min(
                        currentPage * ITEMS_PER_PAGE,
                        filteredItems.length
                      )}`}
                </strong>{" "}
                of <strong className="text-[#1E2420]">{filteredItems.length}</strong> results
              </p>

              <div className="flex flex-wrap items-center gap-2">
                {hasActiveFilters ? (
                  <>
                    {reportType !== "all" && (
                      <span className="px-2.5 py-0.5 rounded-full bg-[#ECE8DE] border border-[#DDD7CB] font-label text-[11px] font-medium text-[#1E2420] capitalize">
                        {reportType}
                      </span>
                    )}
                    {selectedCategory !== "all" && (
                      <span className="px-2.5 py-0.5 rounded-full bg-[#ECE8DE] border border-[#DDD7CB] font-label text-[11px] font-medium text-[#1E2420] capitalize">
                        {selectedCategory.replace("_", " ")}
                      </span>
                    )}
                    {searchQuery && (
                      <span className="px-2.5 py-0.5 rounded-full bg-[#E2F0E4] text-[#0B2B1D] font-label text-[11px] font-medium">
                        &ldquo;{searchQuery}&rdquo;
                      </span>
                    )}
                  </>
                ) : (
                  <span className="font-label text-[12px] font-medium text-[#245B45]">
                    Sorted by: Most Recent
                  </span>
                )}
              </div>
            </div>

            {/* Empty State */}
            {filteredItems.length === 0 ? (
              <div className="p-12 sm:p-16 text-center rounded-2xl bg-[#FAF8F4] border border-[#DDD7CB] shadow-xs space-y-4">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-[#ECE8DE] border border-[#DDD7CB] flex items-center justify-center text-[#245B45]">
                  <Search className="w-6 h-6" />
                </div>

                <div className="space-y-1.5 max-w-md mx-auto">
                  <h3 className="font-headline text-[22px] font-semibold text-[#1E2420]">
                    No Matching Items in Sylhet
                  </h3>
                  <p className="font-body text-[14px] text-[#3F4742] leading-relaxed">
                    {searchQuery
                      ? `No active reports match "${searchQuery}". Try searching with different keywords, brands, or color descriptions.`
                      : "No reports found for the selected category and location filters. Try broadening your filter parameters."}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="px-4 py-2 rounded-lg bg-[#ECE8DE] hover:bg-[#DDD7CB] text-[#1E2420] font-label text-[13px] font-medium border border-[#DDD7CB] transition cursor-pointer"
                  >
                    Clear All Filters
                  </button>
                  <Link
                    href="/?report=lost"
                    className="px-5 py-2 rounded-lg bg-[#245B45] hover:bg-[#1E2420] text-[#F5F2EB] font-label text-[13px] font-medium transition"
                  >
                    Post a Lost Report
                  </Link>
                </div>
              </div>
            ) : (
              /* Items Grid */
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 items-stretch">
                {paginatedItems.map((item, index) => {
                  const isLost = (item.type || item.reportType) === "lost";
                  const rawUrl =
                    (item.imageUrls && item.imageUrls.length > 0 && item.imageUrls[0]) ||
                    (item.images && item.images.length > 0 && item.images[0].previewUrl) ||
                    null;
                  const imageUrl = resolveImageUrl(rawUrl);
                  const campusZone = formatSylhetLocation(
                    item.location?.campusZone || item.campusLocation
                  );
                  const displayId = item._id || item.id;

                  const rawBrand = item.brand?.trim() || "";
                  const hasValidBrand = rawBrand && !/^none$/i.test(rawBrand);
                  const rawColor = item.primaryColor?.trim() || "";
                  const hasValidColor = rawColor && !/^none$/i.test(rawColor);
                  const metaLine = [
                    (item.category || "General").replace("_", " "),
                    hasValidBrand ? rawBrand : null,
                    hasValidColor ? rawColor : null,
                  ]
                    .filter(Boolean)
                    .join(" · ");

                  return (
                    <article
                      key={displayId}
                      className="editorial-card group h-full rounded-2xl overflow-hidden flex flex-col justify-between"
                    >
                      <div>
                        <div className="relative aspect-[4/3] bg-[#ECE8DE] overflow-hidden">
                          <SafeItemImage
                            src={imageUrl}
                            alt={item.title}
                            eager={index < 6}
                            containerClassName="w-full h-full"
                            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                            fallback={
                              <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-[#ECE8DE]">
                                <Compass className="w-7 h-7 text-[#245B45]" />
                                <span className="text-[11px] font-medium text-[#545D57] uppercase tracking-wider">
                                  Verified Report
                                </span>
                              </div>
                            }
                          />

                          <span
                            className={`absolute top-3 left-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-label text-[12px] leading-[14px] font-medium shadow-xs ${
                              isLost
                                ? "bg-[#F9EBD2] text-[#3B2804]"
                                : "bg-[#E2F0E4] text-[#0B2B1D]"
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                isLost ? "bg-[#B89B63]" : "bg-[#245B45]"
                              }`}
                            />
                            <span>{isLost ? "Lost" : "Found"}</span>
                          </span>
                        </div>

                        <div className="p-6 flex flex-col gap-2">
                          <span className="font-label text-[12px] uppercase tracking-wider text-[#245B45] font-medium truncate">
                            {metaLine}
                          </span>
                          <h2 className="font-headline text-[21px] leading-[28px] font-semibold text-[#1E2420] line-clamp-1 group-hover:text-[#245B45] transition-colors">
                            {item.title}
                          </h2>
                          <div className="flex items-center justify-between gap-2 text-[12px] text-[#3F4742] pt-1">
                            <span className="inline-flex items-center gap-1 truncate">
                              <MapPin className="w-3.5 h-3.5 text-[#245B45] shrink-0" />
                              <span className="truncate">{campusZone || "Sylhet"}</span>
                            </span>
                            <span className="inline-flex items-center gap-1 shrink-0 tabular-nums text-[#545D57]">
                              <Calendar className="w-3 h-3" />
                              {formatReportDate(item.dateTime)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <footer className="px-6 pb-5 pt-3 border-t border-[#DDD7CB]">
                        {isLost ? (
                          <button
                            type="button"
                            onClick={() => setSelectedLostItem(item)}
                            className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-[#245B45] text-[#F5F2EB] font-label text-[13px] font-medium hover:bg-[#1E2420] transition-colors duration-150 cursor-pointer"
                          >
                            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Check Matching Items</span>
                          </button>
                        ) : item.status === "claimed" ? (
                          <div className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-[#ECE8DE] text-[#3F4742] border border-[#DDD7CB] font-label text-[13px] font-medium">
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#245B45]" />
                            <span>Claimed &amp; Verified</span>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setClaimItem(item)}
                            className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-lg border border-[#DDD7CB] bg-[#FAF8F4] text-[#245B45] font-label text-[13px] font-medium hover:bg-[#E2F0E4]/50 transition-colors duration-150 cursor-pointer"
                          >
                            <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Claim This Item</span>
                          </button>
                        )}
                      </footer>
                    </article>
                  );
                })}
              </div>
            )}

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="pt-6 border-t border-[#DDD7CB] flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                  disabled={currentPage === 1}
                  className="px-4 py-2 rounded-lg bg-[#FAF8F4] border border-[#DDD7CB] text-[13px] font-medium text-[#1E2420] hover:bg-[#ECE8DE] transition disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  &larr; Previous
                </button>

                <div className="flex items-center gap-1.5">
                  {Array.from({ length: totalPages }).map((_, idx) => {
                    const pageNum = idx + 1;
                    return (
                      <button
                        key={pageNum}
                        type="button"
                        onClick={() => setCurrentPage(pageNum)}
                        className={`w-8 h-8 rounded-lg text-[13px] font-medium tabular-nums transition cursor-pointer ${
                          currentPage === pageNum
                            ? "bg-[#245B45] text-[#F5F2EB]"
                            : "bg-[#FAF8F4] text-[#3F4742] hover:bg-[#ECE8DE] border border-[#DDD7CB]"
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
                  className="px-4 py-2 rounded-lg bg-[#FAF8F4] border border-[#DDD7CB] text-[13px] font-medium text-[#1E2420] hover:bg-[#ECE8DE] transition disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  Next &rarr;
                </button>
              </div>
            )}
          </div>
        </div>
      </main>

      <Footer onOpenWeights={() => setIsWeightsOpen(true)} />

      <MatchesModal
        lostItem={selectedLostItem}
        isOpen={Boolean(selectedLostItem)}
        onClose={() => setSelectedLostItem(null)}
        onClaimCandidate={(candidate) => {
          const existing = items.find((it) => (it._id || it.id) === candidate.itemId);
          const fallbackItem: StoredItemReport = {
            id: candidate.itemId,
            _id: candidate.itemId,
            reportType: "found",
            title: candidate.title,
            category: candidate.category as StoredItemReport["category"],
            brand: candidate.brand || "",
            primaryColor: candidate.primaryColor || "",
            secondaryColor: "",
            campusLocation: candidate.campusZone,
            specificLocation: candidate.specificLocation,
            dateTime: candidate.dateTime,
            description: candidate.explanation || "",
            images: [],
            imageUrls: candidate.imageUrls || [],
            createdAt: candidate.dateTime,
            status: "open",
          };
          setSelectedLostItem(null);
          setClaimItem(existing || fallbackItem);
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

      <WeightsModal isOpen={isWeightsOpen} onClose={() => setIsWeightsOpen(false)} />
    </div>
  );
}
