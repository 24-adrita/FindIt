"use client";

import React, { useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  Search,
  MapPin,
  Clock,
  HelpCircle,
  RefreshCw,
  AlertCircle,
  Sparkles,
  CheckCircle2,
  LayoutGrid,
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
} from "lucide-react";
import { StoredItemReport, CAMPUS_LOCATIONS } from "../types/item";
import { resolveImageUrl } from "../services/api";
import SafeItemImage from "./SafeItemImage";

const CampusMapView = dynamic(() => import("./CampusMapView"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[480px] bg-white rounded-2xl flex items-center justify-center text-slate-600 text-sm border border-[#252E27]">
      Loading Sylhet interactive map...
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
  onViewModeChange?: (mode: "grid" | "map") => void;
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
  onViewModeChange,
}: RecentItemsListProps) {
  const DEFAULT_PAGE_SIZE = 6;
  const [filterType, setFilterType] = useState<"all" | "lost" | "found">(externalType || "all");
  const [searchQuery, setSearchQuery] = useState(externalSearch || "");
  const [selectedCategory, setSelectedCategory] = useState<string>(externalCategory || "all");
  const [viewMode, setViewMode] = useState<"grid" | "map">(externalViewMode || "grid");
  const [visibleCount, setVisibleCount] = useState<number>(DEFAULT_PAGE_SIZE);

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

  const filterKey = `${searchQuery}|${selectedCategory}|${filterType}`;
  const [prevFilterKey, setPrevFilterKey] = useState(filterKey);
  if (filterKey !== prevFilterKey) {
    setPrevFilterKey(filterKey);
    setVisibleCount(DEFAULT_PAGE_SIZE);
  }

  const formatLocationName = (locationIdOrName?: string) => {
    if (!locationIdOrName) return "Sylhet Metropolitan";
    const raw = locationIdOrName.trim();

    const knownMap: Record<string, string> = {
      syl_zinda: "Zindabazar Point",
      syl_amber: "Amberkhana Stand",
      syl_bandar: "Bandarbazar / Court Point",
      syl_mu: "Metropolitan University",
      syl_sust: "SUST Campus Hub",
      syl_rail_bus: "Kadamtali Transit Hub",
      syl_shibganj: "Shibganj / Tilagarh",
      syl_osmani_med: "Osmani Medical College",
      syl_dargah: "Shah Jalal Dargah",
      syl_upashahar: "Shahjalal Upashahar",
      syl_airport: "Osmani Airport (ZIA)",
      lib_main: "Central University Library",
      sci_eng: "Science & Engineering Complex",
      dining_hall: "Campus Cafeteria",
      stu_union: "Central Community Hub",
      sports_rec: "Sports & Recreation Center",
      dorm_east: "East Residence Halls",
      dorm_west: "West Residence Halls",
      auditorium: "Grand Auditorium",
      admin_bldg: "Admin Registrar Building",
      bus_stop: "Campus Shuttle Stop",
    };

    if (knownMap[raw.toLowerCase()]) {
      return knownMap[raw.toLowerCase()];
    }

    const found = CAMPUS_LOCATIONS.find(
      (l) => l.id.toLowerCase() === raw.toLowerCase() || l.name.toLowerCase() === raw.toLowerCase()
    );
    if (found) {
      return found.name.split(" (")[0];
    }

    if (raw.startsWith("syl_")) {
      const clean = raw.replace("syl_", "");
      return clean.charAt(0).toUpperCase() + clean.slice(1) + " Hub";
    }

    return raw;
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
      });
    } catch {
      return "Recently";
    }
  };

  const getCategoryMeta = (cat?: string) => {
    switch (cat?.toLowerCase()) {
      case "electronics":
        return { label: "Electronics", icon: <Laptop className="w-5 h-5 text-[#45B58A]" /> };
      case "id_cards":
        return { label: "ID & Docs", icon: <CreditCard className="w-5 h-5 text-[#45B58A]" /> };
      case "books_notes":
        return { label: "Books & Notes", icon: <BookOpen className="w-5 h-5 text-[#45B58A]" /> };
      case "bags_wallets":
        return { label: "Wallets & Bags", icon: <Briefcase className="w-5 h-5 text-[#45B58A]" /> };
      case "bottles_accessories":
        return { label: "Accessories", icon: <Coffee className="w-5 h-5 text-[#45B58A]" /> };
      case "keys":
        return { label: "Keys", icon: <Key className="w-5 h-5 text-[#45B58A]" /> };
      case "clothing":
        return { label: "Clothing", icon: <Shirt className="w-5 h-5 text-[#45B58A]" /> };
      default:
        return { label: "Belonging", icon: <Tag className="w-5 h-5 text-[#45B58A]" /> };
    }
  };

  const filteredItems = items.filter((item) => {
    const rawUrl =
      (item.imageUrls && item.imageUrls.length > 0 && item.imageUrls[0]) ||
      (item.images && item.images.length > 0 && item.images[0].previewUrl) ||
      null;
    if (!rawUrl || typeof rawUrl !== "string" || rawUrl.trim() === "") return false;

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

  const CATEGORY_OPTIONS = [
    { id: "all", label: "All Items" },
    { id: "electronics", label: "Electronics" },
    { id: "bags_wallets", label: "Wallets & Bags" },
    { id: "id_cards", label: "ID Cards" },
    { id: "keys", label: "Keys" },
    { id: "bottles_accessories", label: "Accessories" },
    { id: "books_notes", label: "Books & Notes" },
    { id: "clothing", label: "Clothing" },
  ];

  const activeCategories = CATEGORY_OPTIONS.filter(
    (cat) => cat.id === "all" || items.some((it) => it.category === cat.id)
  );

  const lostCount = items.filter((i) => (i.type || i.reportType) === "lost").length;
  const foundCount = items.filter((i) => (i.type || i.reportType) === "found").length;

  return (
    <section className="w-full py-4">
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-6 border-b border-[#252E27]">
        <div className="space-y-1">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#F3F4EF] tracking-tight">
            Lost &amp; Found Reports
          </h2>
          <p className="text-xs text-[#9AA49C] tabular-nums">
            {isLive ? "Live in Sylhet" : "Local Preview"} &middot; {items.length} reports
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:w-56">
            <Search className="w-3.5 h-3.5 text-[#6D7870] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search items..."
              className="w-full pl-8 pr-10 py-2 rounded-lg border border-[#252E27] bg-[#161B18] text-xs text-[#F3F4EF] placeholder:text-[#6D7870] linear-input-focus"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6D7870] hover:text-[#F3F4EF] cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            ) : (
              <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-mono text-[#6D7870] pointer-events-none">
                ⌘K
              </span>
            )}
          </div>

          {/* Type Filter */}
          <div className="inline-flex items-center p-1 bg-[#161B18] rounded-lg border border-[#252E27] tabular-nums">
            <button
              type="button"
              onClick={() => setFilterType("all")}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                filterType === "all"
                  ? "bg-[#1C231E] text-[#F3F4EF]"
                  : "text-[#9AA49C] hover:text-[#F3F4EF]"
              }`}
            >
              All ({items.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterType("lost")}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                filterType === "lost"
                  ? "bg-amber-500/15 text-amber-300"
                  : "text-[#9AA49C] hover:text-amber-300"
              }`}
            >
              Lost ({lostCount})
            </button>
            <button
              type="button"
              onClick={() => setFilterType("found")}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                filterType === "found"
                  ? "bg-[#45B58A] text-[#0D120F] font-semibold"
                  : "text-[#9AA49C] hover:text-[#45B58A]"
              }`}
            >
              Found ({foundCount})
            </button>
          </div>

          {/* Grid / Map View Toggle */}
          <div className="inline-flex items-center p-1 bg-[#161B18] rounded-lg border border-[#252E27]">
            <button
              type="button"
              onClick={() => {
                setViewMode("grid");
                onViewModeChange?.("grid");
              }}
              className={`inline-flex items-center gap-1.5 py-1.5 px-2.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                viewMode === "grid"
                  ? "bg-[#1C231E] text-[#F3F4EF]"
                  : "text-[#6D7870] hover:text-[#F3F4EF]"
              }`}
              title="Card Grid View"
              aria-label="Grid view"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Grid</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setViewMode("map");
                onViewModeChange?.("map");
              }}
              className={`inline-flex items-center gap-1.5 py-1.5 px-2.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                viewMode === "map"
                  ? "bg-[#45B58A] text-[#0D120F] font-semibold"
                  : "text-[#9AA49C] hover:text-[#F3F4EF]"
              }`}
              title="Interactive Map View"
              aria-label="Map view"
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>Map</span>
            </button>
          </div>

          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={isLoading}
              title="Refresh reports"
              aria-label="Refresh reports"
              className="p-2 rounded-lg border border-[#252E27] bg-[#161B18] hover:border-[#38473C] text-[#9AA49C] hover:text-[#F3F4EF] transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin text-[#45B58A]" : ""}`} />
            </button>
          )}
        </div>
      </div>

      {/* Category Filter Strip */}
      <div className="mt-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          {activeCategories.map((cat) => {
            const count =
              cat.id === "all"
                ? items.length
                : items.filter((it) => it.category === cat.id).length;
            const isSelected = selectedCategory === cat.id;

            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5 tabular-nums ${
                  isSelected
                    ? "bg-[#45B58A] text-[#0D120F] font-semibold"
                    : "bg-[#161B18] text-[#9AA49C] border border-[#252E27] hover:border-[#38473C] hover:text-[#F3F4EF]"
                }`}
              >
                <span>{cat.label}</span>
                <span className={`text-[11px] ${isSelected ? "text-[#0D120F]/75" : "text-[#6D7870]"}`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <span className="text-xs text-[#6D7870] shrink-0 hidden md:block tabular-nums">
          Showing {Math.min(visibleCount, filteredItems.length)} of {filteredItems.length}
        </span>
      </div>

      {error && (
        <div className="mt-4 p-3 rounded-xl bg-[#161B18] border border-[#252E27] text-[#9AA49C] text-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>Displaying local preview data. Live backend is currently unreachable.</span>
          </div>
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              className="px-3 py-1 bg-[#1C231E] hover:bg-[#252E27] text-[#F3F4EF] rounded-lg font-medium text-xs transition-colors cursor-pointer"
            >
              Retry
            </button>
          )}
        </div>
      )}

      {viewMode === "map" ? (
        <div className="mt-6">
          <CampusMapView
            items={filteredItems}
            onFindMatches={onFindMatches}
            onClaimItem={onClaimItem}
          />
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="mt-8 p-12 text-center rounded-2xl border border-[#252E27] bg-[#161B18]">
          <div className="w-11 h-11 rounded-xl bg-[#101311] border border-[#252E27] flex items-center justify-center mx-auto mb-3">
            <HelpCircle className="w-5 h-5 text-[#45B58A]" />
          </div>
          <h4 className="font-display text-base font-semibold text-[#F3F4EF]">
            No matching reports found
          </h4>
          <p className="text-xs text-[#9AA49C] mt-1 max-w-sm mx-auto">
            Try adjusting your search query, selecting another category, or resetting filters.
          </p>
          <div className="mt-4">
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setSelectedCategory("all");
                setFilterType("all");
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1C231E] hover:bg-[#252E27] text-[#F3F4EF] font-medium text-xs border border-[#252E27] transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5 text-[#45B58A]" />
              Reset Filters
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-8">
          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {displayedItems.map((item) => {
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
              const itemSubtitle =
                [hasValidBrand ? rawBrand : null, hasValidColor ? rawColor : null]
                  .filter(Boolean)
                  .join(" · ") || categoryMeta.label;

              const handleCardClick = () => {
                if (isLost && onFindMatches) {
                  onFindMatches(item);
                } else if (!isLost && item.status !== "claimed" && onClaimItem) {
                  onClaimItem(item);
                }
              };

              return (
                <article
                  key={displayId}
                  onClick={handleCardClick}
                  className="group rounded-2xl border border-[#252E27] bg-[#161B18] hover:border-[#38473C] hover:bg-[#19201B] transition-colors overflow-hidden flex flex-col justify-between cursor-pointer"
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
                            <span className="p-3 rounded-xl bg-[#161B18] border border-[#252E27]">
                              {categoryMeta.icon}
                            </span>
                            <span className="text-[11px] font-medium text-[#6D7870]">
                              {categoryMeta.label}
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
                      <h4 className="font-display text-[15px] font-semibold text-[#F3F4EF] line-clamp-1 group-hover:text-[#45B58A] transition-colors">
                        {item.title}
                      </h4>
                      <p className="text-xs text-[#9AA49C] line-clamp-1">{itemSubtitle}</p>
                    </div>
                  </div>

                  <div className="px-4 pb-4 space-y-3">
                    <div className="pt-3 border-t border-[#222A24] flex items-center justify-between text-xs text-[#9AA49C]">
                      <div className="flex items-center gap-1.5 min-w-0 pr-2">
                        <MapPin className="w-3.5 h-3.5 text-[#6D7870] shrink-0" />
                        <span className="truncate">{zoneName}</span>
                      </div>
                      <div className="flex items-center gap-1 text-[11px] text-[#6D7870] shrink-0 tabular-nums">
                        <Clock className="w-3 h-3" />
                        <span>{dateLabel}</span>
                      </div>
                    </div>

                    <div className="pt-2.5 border-t border-[#222A24] flex items-center justify-between text-xs">
                      {isLost ? (
                        <span className="inline-flex items-center gap-1.5 font-medium text-[#F3F4EF] group-hover:text-[#45B58A] transition-colors w-full justify-between">
                          <span className="inline-flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5 text-[#45B58A]" />
                            View AI Matches
                          </span>
                          <ArrowRight className="w-3.5 h-3.5 text-[#6D7870] group-hover:text-[#45B58A] group-hover:translate-x-0.5 transition-all" />
                        </span>
                      ) : item.status === "claimed" ? (
                        <span className="inline-flex items-center gap-1.5 font-medium text-[#6D7870]">
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#45B58A]" />
                          Claimed &amp; Resolved
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 font-semibold text-[#45B58A] w-full justify-between">
                          <span className="inline-flex items-center gap-1.5">
                            <ShieldCheck className="w-3.5 h-3.5" />
                            Claim Item
                          </span>
                          <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                        </span>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {filteredItems.length > DEFAULT_PAGE_SIZE && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-[#252E27]">
              <div className="text-xs text-[#9AA49C] tabular-nums">
                Showing <strong className="text-[#F3F4EF]">{displayedItems.length}</strong> of{" "}
                <strong className="text-[#F3F4EF]">{filteredItems.length}</strong> reports
              </div>

              <div className="flex items-center gap-2">
                <Link
                  href="/explore"
                  className="px-4 py-2 rounded-lg bg-[#161B18] hover:bg-[#1C231E] text-[#F3F4EF] border border-[#252E27] font-medium text-xs transition-colors inline-flex items-center gap-1.5"
                >
                  <span>Full Explorer</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#45B58A]" />
                </Link>

                {hasMore && (
                  <button
                    type="button"
                    onClick={() => setVisibleCount((prev) => Math.min(prev + 6, filteredItems.length))}
                    className="px-4 py-2 rounded-lg bg-[#45B58A] hover:bg-[#4EC497] text-[#0D120F] font-semibold text-xs transition-colors cursor-pointer"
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
                    className="px-3.5 py-2 rounded-lg border border-[#252E27] bg-[#161B18] hover:bg-[#1C231E] text-[#9AA49C] hover:text-[#F3F4EF] font-medium text-xs transition-colors cursor-pointer"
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
