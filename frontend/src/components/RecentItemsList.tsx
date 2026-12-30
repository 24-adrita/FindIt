"use client";

import React, { useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  Search,
  MapPin,
  Calendar,
  HelpCircle,
  RefreshCw,
  AlertCircle,
  Sparkles,
  CheckCircle2,
  Laptop,
  CreditCard,
  BookOpen,
  Briefcase,
  Coffee,
  Key,
  Shirt,
  Tag,
  X,
  ArrowRight,
  ShieldCheck,
  LayoutGrid,
  Map as MapIcon,
} from "lucide-react";
import { StoredItemReport, formatSylhetLocation } from "../types/item";
import { resolveImageUrl } from "../services/api";
import SafeItemImage from "./SafeItemImage";
import ScrollReveal from "./ScrollReveal";

const CampusMapView = dynamic(() => import("./CampusMapView"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[480px] bg-[#ECE8DE] rounded-2xl flex items-center justify-center text-[#3F4742] text-[14px] border border-[#DDD7CB]">
      Loading Sylhet Interactive Map...
    </div>
  ),
});

interface RecentItemsListProps {
  items: StoredItemReport[];
  isLoading?: boolean;
  error?: string | null;
  onRefresh?: () => void;
  isLive?: boolean;
  onFindMatches?: (item: StoredItemReport) => void;
  onClaimItem?: (item: StoredItemReport) => void;
  externalSearch?: string;
  externalCategory?: string;
  externalType?: "all" | "lost" | "found";
  externalViewMode?: "grid" | "map";
}

export default function RecentItemsList({
  items,
  isLoading = false,
  error = null,
  onRefresh,
  isLive = false,
  onFindMatches,
  onClaimItem,
  externalSearch,
  externalCategory,
  externalType,
  externalViewMode,
}: RecentItemsListProps) {
  const DEFAULT_PAGE_SIZE = 6;
  const [filterType, setFilterType] = useState<"all" | "lost" | "found">(externalType || "all");
  const [searchQuery, setSearchQuery] = useState(externalSearch || "");
  const [selectedCategory, setSelectedCategory] = useState<string>(externalCategory || "all");
  const [viewMode, setViewMode] = useState<"grid" | "map">(externalViewMode || "grid");
  const [visibleCount, setVisibleCount] = useState<number>(DEFAULT_PAGE_SIZE);

  // Sync external filters
  const [prevExternalSearch, setPrevExternalSearch] = useState(externalSearch);
  if (externalSearch !== prevExternalSearch) {
    setPrevExternalSearch(externalSearch);
    if (externalSearch !== undefined) setSearchQuery(externalSearch);
  }

  const [prevExternalCategory, setPrevExternalCategory] = useState(externalCategory);
  if (externalCategory !== prevExternalCategory) {
    setPrevExternalCategory(externalCategory);
    if (externalCategory !== undefined) setSelectedCategory(externalCategory);
  }

  const [prevExternalType, setPrevExternalType] = useState(externalType);
  if (externalType !== prevExternalType) {
    setPrevExternalType(externalType);
    if (externalType !== undefined) setFilterType(externalType);
  }

  const [prevExternalViewMode, setPrevExternalViewMode] = useState(externalViewMode);
  if (externalViewMode !== prevExternalViewMode) {
    setPrevExternalViewMode(externalViewMode);
    if (externalViewMode !== undefined) setViewMode(externalViewMode);
  }

  // Reset pagination count on filter change
  const filterKey = `${searchQuery}|${selectedCategory}|${filterType}`;
  const [prevFilterKey, setPrevFilterKey] = useState(filterKey);
  if (filterKey !== prevFilterKey) {
    setPrevFilterKey(filterKey);
    setVisibleCount(DEFAULT_PAGE_SIZE);
  }

  const formatLocationName = (locationIdOrName?: string) => {
    return formatSylhetLocation(locationIdOrName);
  };

  const formatReportDate = (dateTimeVal?: string | Date) => {
    if (!dateTimeVal) return "Recently";
    try {
      const d = new Date(dateTimeVal);
      if (isNaN(d.getTime())) {
        return typeof dateTimeVal === "string" ? dateTimeVal.slice(0, 10) : "Recently";
      }

      return d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    } catch {
      return "Recently";
    }
  };

  const getCategoryMeta = (cat?: string) => {
    switch (cat?.toLowerCase()) {
      case "electronics":
        return { label: "Electronics", icon: <Laptop className="w-5 h-5 text-[#245B45]" /> };
      case "id_cards":
        return { label: "ID & Docs", icon: <CreditCard className="w-5 h-5 text-[#245B45]" /> };
      case "books_notes":
        return { label: "Books & Notes", icon: <BookOpen className="w-5 h-5 text-[#245B45]" /> };
      case "bags_wallets":
        return { label: "Wallets & Bags", icon: <Briefcase className="w-5 h-5 text-[#245B45]" /> };
      case "bottles_accessories":
        return { label: "Accessories", icon: <Coffee className="w-5 h-5 text-[#245B45]" /> };
      case "keys":
        return { label: "Keys", icon: <Key className="w-5 h-5 text-[#245B45]" /> };
      case "clothing":
        return { label: "Clothing", icon: <Shirt className="w-5 h-5 text-[#245B45]" /> };
      default:
        return { label: "Belonging", icon: <Tag className="w-5 h-5 text-[#245B45]" /> };
    }
  };

  const filteredItems = items.filter((item) => {
    const itemType = (item.type || item.reportType || "lost").toLowerCase();
    const matchesType = filterType === "all" || itemType === filterType;

    const q = searchQuery.toLowerCase().trim();
    const locZone = item.location?.campusZone || item.campusLocation || "";
    const locSpot = item.location?.specificLocation || item.specificLocation || "";

    const matchesSearch =
      q === "" ||
      (item.title && item.title.toLowerCase().includes(q)) ||
      (item.description && item.description.toLowerCase().includes(q)) ||
      (item.brand && item.brand.toLowerCase().includes(q)) ||
      (item.primaryColor && item.primaryColor.toLowerCase().includes(q)) ||
      locZone.toLowerCase().includes(q) ||
      locSpot.toLowerCase().includes(q);

    const matchesCategory =
      selectedCategory === "all" || item.category === selectedCategory;

    return matchesType && matchesSearch && matchesCategory;
  });

  const displayedItems = filteredItems.slice(0, visibleCount);
  const hasMore = visibleCount < filteredItems.length;

  const CATEGORY_PILLS = [
    { id: "all", label: "All Categories" },
    { id: "electronics", label: "Electronics" },
    { id: "bags_wallets", label: "Wallets & Bags" },
    { id: "id_cards", label: "ID Cards" },
    { id: "keys", label: "Keys" },
    { id: "bottles_accessories", label: "Accessories" },
    { id: "books_notes", label: "Books & Notes" },
    { id: "clothing", label: "Clothing" },
    { id: "other", label: "Other" },
  ];

  const activeCategories = CATEGORY_PILLS.filter(
    (pill) => pill.id === "all" || items.some((it) => it.category === pill.id)
  );

  const lostCount = items.filter((i) => (i.type || i.reportType) === "lost").length;
  const foundCount = items.filter((i) => (i.type || i.reportType) === "found").length;

  return (
    <section className="w-full py-4 flex flex-col gap-6">
      {/* 1. Section Header & Status Tabs + Grid/Map Toggle */}
      <ScrollReveal>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="flex flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="font-display text-[28px] leading-[34px] lg:text-[40px] lg:leading-[48px] font-semibold tracking-[-0.4px] text-[#1E2420]">
                Recent <span className="italic text-[#245B45]">Sylhet Reports</span>
              </h2>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E2F0E4] text-[#0B2B1D] font-label text-[12px] font-medium tabular-nums">
                <span className="w-1.5 h-1.5 rounded-full bg-[#245B45]" aria-hidden="true" />
                <span>{isLive ? `Live · ${items.length} reports` : `${items.length} reports`}</span>
              </span>
            </div>
            <p className="font-body text-[14px] leading-[22px] text-[#3F4742]">
              Browse recently found and lost belongings verified across Sylhet with AI matching.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Lost / Found Tabs */}
            <div
              role="tablist"
              aria-label="Filter by item status"
              className="inline-flex items-center p-1 rounded-lg bg-[#ECE8DE] border border-[#DDD7CB]"
            >
              <button
                type="button"
                role="tab"
                aria-selected={filterType === "all"}
                onClick={() => setFilterType("all")}
                className={`px-3.5 py-1.5 rounded-md font-label text-[12px] font-medium transition-colors duration-150 cursor-pointer tabular-nums ${
                  filterType === "all"
                    ? "bg-[#FAF8F4] text-[#1E2420] shadow-xs"
                    : "text-[#3F4742] hover:text-[#1E2420]"
                }`}
              >
                All ({items.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={filterType === "found"}
                onClick={() => setFilterType("found")}
                className={`px-3.5 py-1.5 rounded-md font-label text-[12px] font-medium transition-colors duration-150 cursor-pointer tabular-nums ${
                  filterType === "found"
                    ? "bg-[#FAF8F4] text-[#245B45] shadow-xs"
                    : "text-[#3F4742] hover:text-[#1E2420]"
                }`}
              >
                Found ({foundCount})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={filterType === "lost"}
                onClick={() => setFilterType("lost")}
                className={`px-3.5 py-1.5 rounded-md font-label text-[12px] font-medium transition-colors duration-150 cursor-pointer tabular-nums ${
                  filterType === "lost"
                    ? "bg-[#FAF8F4] text-[#996B1D] shadow-xs"
                    : "text-[#3F4742] hover:text-[#1E2420]"
                }`}
              >
                Lost ({lostCount})
              </button>
            </div>

            {/* Grid / Map Toggle */}
            <div className="inline-flex items-center p-1 rounded-lg bg-[#ECE8DE] border border-[#DDD7CB]">
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                aria-label="Grid view"
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-label text-[12px] font-medium transition-colors duration-150 cursor-pointer ${
                  viewMode === "grid"
                    ? "bg-[#FAF8F4] text-[#1E2420] shadow-xs"
                    : "text-[#3F4742] hover:text-[#1E2420]"
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Grid</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("map")}
                aria-label="Map view"
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-label text-[12px] font-medium transition-colors duration-150 cursor-pointer ${
                  viewMode === "map"
                    ? "bg-[#FAF8F4] text-[#1E2420] shadow-xs"
                    : "text-[#3F4742] hover:text-[#1E2420]"
                }`}
              >
                <MapIcon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Map</span>
              </button>
            </div>
          </div>
        </div>
      </ScrollReveal>

      {/* 2. Search & Category Filter Bar */}
      <ScrollReveal delayMs={60}>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-[#ECE8DE] border border-[#DDD7CB] rounded-2xl p-4 shadow-[0_2px_8px_rgba(30,36,32,0.03)]">
          <div className="relative w-full lg:w-72 lg:min-w-[280px] shrink-0">
            <Search
              className="w-4 h-4 text-[#3F4742] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search item, brand, or zone..."
              aria-label="Search lost and found items"
              className="w-full pl-10 pr-8 py-2 rounded-lg bg-[#FAF8F4] border border-[#DDD7CB] text-[#1E2420] font-body text-[14px] placeholder:text-[#636C66] placeholder:opacity-100 focus:border-[#245B45] focus:ring-2 focus:ring-[#245B45]/15 focus:outline-none transition"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#545D57] hover:text-[#1E2420] cursor-pointer p-0.5"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Category filters">
            {activeCategories.map((pill) => {
              const count =
                pill.id === "all"
                  ? items.length
                  : items.filter((it) => it.category === pill.id).length;
              const isSelected = selectedCategory === pill.id;

              return (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setSelectedCategory(pill.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full font-label text-[12px] font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap ${
                    isSelected
                      ? "bg-[#245B45] text-[#F5F2EB]"
                      : "bg-[#FAF8F4] text-[#3F4742] border border-[#DDD7CB] hover:bg-[#E3DDD0] hover:text-[#1E2420]"
                  }`}
                >
                  <span>{pill.label}</span>
                  <span
                    className={`text-[11px] tabular-nums ${
                      isSelected ? "text-[#E6E1D6]" : "text-[#545D57]"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </ScrollReveal>

      {/* Backend fallback notice */}
      {error && (
        <div className="p-3.5 rounded-xl bg-[#FAF8F4] border border-[#DDD7CB] text-[#3F4742] text-[13px] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-[#996B1D] shrink-0" />
            <span>Displaying local preview data. Live backend is currently unreachable.</span>
          </div>
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              className="px-3 py-1 bg-[#ECE8DE] hover:bg-[#DDD7CB] text-[#1E2420] border border-[#DDD7CB] rounded-lg font-medium text-[12px] transition cursor-pointer"
            >
              Retry
            </button>
          )}
        </div>
      )}

      {/* 3. Content Area: Map or Editorial Grid */}
      {viewMode === "map" ? (
        <div>
          <CampusMapView
            items={filteredItems}
            onFindMatches={onFindMatches}
            onClaimItem={onClaimItem}
          />
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="p-12 text-center rounded-2xl border border-[#DDD7CB] bg-[#FAF8F4] shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-[#ECE8DE] border border-[#DDD7CB] flex items-center justify-center mx-auto mb-3 text-[#245B45]">
            <HelpCircle className="w-6 h-6" />
          </div>
          <h4 className="font-headline text-[20px] font-semibold text-[#1E2420]">
            No matching reports found
          </h4>
          <p className="font-body text-[14px] text-[#3F4742] mt-1 max-w-sm mx-auto">
            Try adjusting your search query, selecting another category, or resetting filters.
          </p>
          <div className="mt-5">
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setSelectedCategory("all");
                setFilterType("all");
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#ECE8DE] hover:bg-[#DDD7CB] text-[#1E2420] font-label text-[13px] font-medium border border-[#DDD7CB] transition cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5 text-[#245B45]" />
              <span>Reset All Filters</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
            {displayedItems.map((item, index) => {
              const isLost = (item.type || item.reportType) === "lost";
              const rawUrl =
                (item.imageUrls && item.imageUrls.length > 0 && item.imageUrls[0]) ||
                (item.images && item.images.length > 0 && item.images[0].previewUrl) ||
                null;
              const imageUrl = resolveImageUrl(rawUrl);

              const zoneName = formatLocationName(
                item.location?.campusZone || item.campusLocation || item.location?.specificLocation
              );
              const dateLabel = formatReportDate(item.dateTime);
              const categoryMeta = getCategoryMeta(item.category);
              const displayId = item._id || item.id;

              const rawBrand = item.brand?.trim() || "";
              const hasValidBrand = rawBrand && !/^none$/i.test(rawBrand);
              const rawColor = item.primaryColor?.trim() || "";
              const hasValidColor = rawColor && !/^none$/i.test(rawColor);
              const metaLine = [
                categoryMeta.label,
                hasValidBrand ? rawBrand : null,
                hasValidColor ? rawColor : null,
              ]
                .filter(Boolean)
                .join(" · ");

              const handlePrimaryAction = () => {
                if (isLost && onFindMatches) {
                  onFindMatches(item);
                } else if (!isLost && item.status !== "claimed" && onClaimItem) {
                  onClaimItem(item);
                }
              };

              return (
                <article
                  key={displayId}
                  onClick={handlePrimaryAction}
                  className="editorial-card group h-full rounded-2xl overflow-hidden flex flex-col justify-between cursor-pointer"
                >
                  <div>
                    <div className="relative aspect-[4/3] w-full bg-[#ECE8DE] overflow-hidden">
                      <SafeItemImage
                        src={imageUrl}
                        alt={item.title}
                        eager={index < 6}
                        containerClassName="w-full h-full"
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                        fallback={
                          <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-[#ECE8DE]">
                            <div className="p-3 rounded-xl bg-[#FAF8F4] border border-[#DDD7CB] shadow-xs">
                              {categoryMeta.icon}
                            </div>
                            <span className="text-[11px] font-medium text-[#545D57] uppercase tracking-wider">
                              Verified Report
                            </span>
                          </div>
                        }
                      />

                      {/* Status Badge */}
                      <span
                        role="status"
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
                          aria-hidden="true"
                        />
                        <span>{isLost ? "Lost" : "Found"}</span>
                      </span>
                    </div>

                    <div className="p-6 flex flex-col gap-2">
                      <header className="flex flex-col gap-1">
                        <span className="font-label text-[12px] leading-[14px] font-medium text-[#245B45] uppercase tracking-wider">
                          {metaLine}
                        </span>
                        <h3 className="font-headline text-[22px] leading-[28px] font-semibold text-[#1E2420] line-clamp-1 group-hover:text-[#245B45] transition-colors">
                          {item.title}
                        </h3>
                      </header>

                      <div className="flex flex-col gap-1 text-[#3F4742] pt-1">
                        <div className="flex items-center gap-1.5 font-body text-[12px] leading-[18px]">
                          <MapPin className="w-3.5 h-3.5 text-[#245B45] shrink-0" aria-hidden="true" />
                          <span className="truncate">{zoneName}</span>
                        </div>
                        <div className="flex items-center gap-1.5 font-body text-[12px] leading-[18px] tabular-nums">
                          <Calendar className="w-3.5 h-3.5 text-[#545D57] shrink-0" aria-hidden="true" />
                          <span>{dateLabel}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <footer className="px-6 pb-5 pt-3 border-t border-[#DDD7CB] flex items-center justify-between gap-2">
                    {isLost ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onFindMatches?.(item);
                        }}
                        className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#245B45] text-[#F5F2EB] font-label text-[13px] font-medium hover:bg-[#1E2420] transition-colors duration-150 cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>View AI Matches</span>
                      </button>
                    ) : item.status === "claimed" ? (
                      <div className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#ECE8DE] text-[#3F4742] border border-[#DDD7CB] font-label text-[13px] font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#245B45]" aria-hidden="true" />
                        <span>Claimed &amp; Resolved</span>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onClaimItem?.(item);
                        }}
                        className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#245B45] text-[#F5F2EB] font-label text-[13px] font-medium hover:bg-[#1E2420] transition-colors duration-150 cursor-pointer"
                      >
                        <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Claim Item</span>
                      </button>
                    )}
                  </footer>
                </article>
              );
            })}
          </div>

          {/* Pagination Controls */}
          {filteredItems.length > DEFAULT_PAGE_SIZE && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-[#DDD7CB]">
              <div className="text-[13px] text-[#3F4742] font-medium tabular-nums">
                Showing <strong className="text-[#1E2420]">{displayedItems.length}</strong> of{" "}
                <strong className="text-[#1E2420]">{filteredItems.length}</strong> reports
              </div>

              <div className="flex items-center gap-2.5">
                <Link
                  href="/explore"
                  className="px-4 py-2 rounded-lg bg-[#FAF8F4] hover:bg-[#ECE8DE] text-[#1E2420] border border-[#DDD7CB] font-label text-[13px] font-medium transition inline-flex items-center gap-1.5"
                >
                  <span>Full Explorer</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#245B45]" />
                </Link>

                {hasMore && (
                  <button
                    type="button"
                    onClick={() => setVisibleCount((prev) => Math.min(prev + 6, filteredItems.length))}
                    className="px-5 py-2 rounded-lg bg-[#245B45] hover:bg-[#1E2420] text-[#F5F2EB] font-label text-[13px] font-medium transition cursor-pointer"
                  >
                    Load More
                  </button>
                )}

                {visibleCount > DEFAULT_PAGE_SIZE && (
                  <button
                    type="button"
                    onClick={() => {
                      setVisibleCount(DEFAULT_PAGE_SIZE);
                      document.getElementById("recent-items")?.scrollIntoView({ behavior: "smooth" });
                    }}
                    className="px-3.5 py-2 rounded-lg border border-[#DDD7CB] bg-[#FAF8F4] hover:bg-[#ECE8DE] text-[#3F4742] hover:text-[#1E2420] font-label text-[13px] font-medium transition cursor-pointer"
                  >
                    Show Less
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
