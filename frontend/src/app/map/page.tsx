"use client";

import React, { useState, useEffect, useCallback } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import Navbar from "../../components/Navbar";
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
  Compass,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  X,
} from "lucide-react";

const DynamicLeafletMap = dynamic(() => import("./MapCanvas"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full bg-white flex flex-col items-center justify-center text-slate-600 gap-3">
      <div className="w-7 h-7 border-2 border-slate-200 border-t-emerald-600 rounded-full animate-spin" />
      <span className="text-xs font-medium">Loading map...</span>
    </div>
  ),
});

export default function MapPage() {
  const [items, setItems] = useState<StoredItemReport[]>(SAMPLE_CAMPUS_ITEMS);

  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState<"all" | "lost" | "found">("all");
  const [selectedZone, setSelectedZone] = useState<string>("all");
  const [focusedItemId, setFocusedItemId] = useState<string | null>(null);

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSheetOpen, setIsMobileSheetOpen] = useState(false);

  const [selectedLostItem, setSelectedLostItem] = useState<StoredItemReport | null>(null);
  const [claimItem, setClaimItem] = useState<StoredItemReport | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<"login" | "register">("login");
  const [isWeightsOpen, setIsWeightsOpen] = useState(false);

  const handleFindMatches = useCallback((item: StoredItemReport) => {
    setSelectedLostItem(item);
  }, []);

  const handleClaimItem = useCallback((item: StoredItemReport) => {
    setClaimItem(item);
  }, []);

  const handleSelectZone = useCallback((zoneId: string) => {
    setSelectedZone(zoneId);
  }, []);

  const loadItems = useCallback(async () => {
    try {
      const data = await fetchItems();
      if (data && data.length > 0) {
        setItems(data);
      }
    } catch {}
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

  const formatLocationName = (locationIdOrName?: string) => {
    if (!locationIdOrName) return "Sylhet Metropolitan";
    const raw = locationIdOrName.trim();

    const knownMap: Record<string, string> = {
      syl_zinda: "Zindabazar Point",
      syl_amber: "Amberkhana Stand",
      syl_bandar: "Bandarbazar / Court Point",
      syl_mu: "Bateshwar Area",
      syl_sust: "Kumargaon Hub",
      syl_rail_bus: "Kadamtali Transit Hub",
      syl_shibganj: "Shibganj / Tilagarh",
      syl_osmani_med: "Osmani Hospital Area",
      syl_dargah: "Shah Jalal Dargah",
      syl_upashahar: "Shahjalal Upashahar",
      syl_airport: "Osmani Airport (ZIA)",
      other: "Sylhet City Center",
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

  const cleanItemTitle = (title?: string) => {
    if (!title) return "Item";
    return title.replace(/^(Found|Lost)\s*[:-]?\s*/i, "").trim();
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

  const filteredItems = items.filter((item) => {
    const itemType = (item.type || item.reportType || "lost").toLowerCase();
    if (filterType !== "all" && itemType !== filterType) return false;

    const locZone = item.location?.campusZone || item.campusLocation || "";
    const locId = item.campusLocation || "";

    if (
      selectedZone !== "all" &&
      locId !== selectedZone &&
      !locZone.toLowerCase().includes(selectedZone.toLowerCase())
    ) {
      return false;
    }

    if (searchQuery.trim() !== "") {
      const q = searchQuery.toLowerCase().trim();
      const matches =
        (item.title && item.title.toLowerCase().includes(q)) ||
        (item.description && item.description.toLowerCase().includes(q)) ||
        (item.brand && item.brand.toLowerCase().includes(q)) ||
        locZone.toLowerCase().includes(q);
      if (!matches) return false;
    }

    return true;
  });

  return (
    <div className="h-screen flex flex-col bg-[#101311] text-[#F3F4EF] overflow-hidden">
      <Navbar
        onOpenWeights={() => setIsWeightsOpen(true)}
        onOpenAuth={(tab) => {
          setAuthModalTab(tab);
          setAuthModalOpen(true);
        }}
      />

      <div className="flex-1 flex min-h-0 overflow-hidden relative">
        {/* Desktop Sidebar */}
        <aside
          className={`hidden md:flex flex-col z-10 shrink-0 bg-[#161B18] border-r border-[#252E27] transition-all duration-200 relative ${
            isSidebarCollapsed ? "w-0 -translate-x-full overflow-hidden" : "w-[340px]"
          }`}
        >
          <div className="p-4 border-b border-[#252E27] space-y-3 bg-[#161B18]">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-semibold text-[#F3F4EF]">
                Sylhet Locations
              </h2>
              <span className="text-xs text-[#9AA49C] tabular-nums">
                {filteredItems.length} mapped
              </span>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#6D7870] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search items or zones..."
                className="w-full pl-8 pr-7 py-2 rounded-lg bg-[#101311] border border-[#252E27] text-xs text-[#F3F4EF] placeholder-[#6D7870] linear-input-focus"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6D7870] hover:text-[#F3F4EF] cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <div className="flex-1 grid grid-cols-3 gap-1 p-0.5 bg-[#101311] rounded-lg border border-[#252E27] text-xs tabular-nums">
                <button
                  type="button"
                  onClick={() => setFilterType("all")}
                  className={`py-1.5 rounded-md font-medium transition-colors cursor-pointer text-center ${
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
                  className={`py-1.5 rounded-md font-medium transition-colors cursor-pointer text-center ${
                    filterType === "lost"
                      ? "bg-amber-500/15 text-amber-300"
                      : "text-[#9AA49C] hover:text-amber-300"
                  }`}
                >
                  Lost
                </button>
                <button
                  type="button"
                  onClick={() => setFilterType("found")}
                  className={`py-1.5 rounded-md font-medium transition-colors cursor-pointer text-center ${
                    filterType === "found"
                      ? "bg-[#45B58A] text-[#0D120F] font-semibold"
                      : "text-[#9AA49C] hover:text-[#45B58A]"
                  }`}
                >
                  Found
                </button>
              </div>

              <select
                value={selectedZone}
                onChange={(e) => setSelectedZone(e.target.value)}
                className="px-2.5 py-2 rounded-lg bg-[#101311] border border-[#252E27] text-xs text-[#F3F4EF] linear-input-focus cursor-pointer max-w-[120px] truncate"
              >
                <option value="all">All Zones</option>
                {CAMPUS_LOCATIONS.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {loc.name.split(" (")[0]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2 no-scrollbar">
            {filteredItems.length === 0 ? (
              <div className="p-8 text-center text-[#9AA49C] text-xs space-y-2">
                <Compass className="w-7 h-7 text-[#6D7870] mx-auto" />
                <p>No mapped items match your filter.</p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setFilterType("all");
                    setSelectedZone("all");
                  }}
                  className="text-[#45B58A] font-medium hover:underline cursor-pointer"
                >
                  Reset Map Filters
                </button>
              </div>
            ) : (
              filteredItems.map((item) => {
                const isLost = (item.type || item.reportType) === "lost";
                const isFocused = (item._id || item.id) === focusedItemId;
                const rawUrl =
                  (item.imageUrls && item.imageUrls[0]) ||
                  (item.images && item.images[0]?.previewUrl) ||
                  null;
                const imageUrl = resolveImageUrl(rawUrl);
                const locZone = formatLocationName(
                  item.location?.campusZone || item.campusLocation
                );
                const dateLabel = formatReportDate(item.dateTime);

                return (
                  <div
                    key={item._id || item.id}
                    onClick={() => setFocusedItemId(item._id || item.id)}
                    className={`p-2.5 rounded-xl transition-colors cursor-pointer flex gap-3 border ${
                      isFocused
                        ? "bg-[#1C231E] border-[#45B58A]/60"
                        : "bg-[#121613] hover:bg-[#19201B] border-[#252E27]"
                    }`}
                  >
                    <div className="w-14 h-14 rounded-lg overflow-hidden bg-[#101311] shrink-0 border border-[#252E27] flex items-center justify-center">
                      <SafeItemImage
                        src={imageUrl}
                        alt={item.title}
                        className="w-full h-full object-cover"
                        fallback={<Compass className="w-5 h-5 text-[#45B58A]" />}
                      />
                    </div>

                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span
                            className={`font-semibold ${
                              isLost ? "text-amber-400" : "text-[#45B58A]"
                            }`}
                          >
                            {isLost ? "Lost" : "Found"}
                          </span>
                          <span className="text-[#6D7870] tabular-nums">
                            {dateLabel}
                          </span>
                        </div>
                        <h4 className="text-xs font-semibold text-[#F3F4EF] truncate mt-1">
                          {cleanItemTitle(item.title)}
                        </h4>
                        <p className="text-[11px] text-[#9AA49C] truncate mt-0.5">
                          {locZone}
                        </p>
                      </div>

                      {isFocused && (
                        <span className="text-[10px] font-medium text-[#45B58A] flex items-center gap-1 mt-1">
                          <span>Focused on map</span>
                          <ArrowRight className="w-2.5 h-2.5" />
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </aside>

        {/* Sidebar Collapse Button */}
        <button
          type="button"
          onClick={() => setIsSidebarCollapsed((prev) => !prev)}
          className="hidden md:flex absolute top-5 z-20 items-center justify-center w-6 h-9 rounded-r-lg bg-[#161B18] border-y border-r border-[#252E27] text-[#9AA49C] hover:text-[#F3F4EF] transition-all cursor-pointer"
          style={{ left: isSidebarCollapsed ? "0px" : "340px" }}
          title={isSidebarCollapsed ? "Expand Reports Sidebar" : "Collapse Sidebar"}
        >
          {isSidebarCollapsed ? (
            <ChevronRight className="w-4 h-4 text-[#45B58A]" />
          ) : (
            <ChevronLeft className="w-4 h-4" />
          )}
        </button>

        {/* Right: Map Canvas */}
        <main className="flex-1 min-w-0 min-h-[420px] h-full relative overflow-hidden bg-white">
          <DynamicLeafletMap
            items={filteredItems}
            focusedItemId={focusedItemId}
            onFindMatches={handleFindMatches}
            onClaimItem={handleClaimItem}
            selectedZone={selectedZone}
            onSelectZone={handleSelectZone}
          />

          <div className="absolute top-4 right-4 z-20">
            <Link
              href="/explore"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/95 hover:bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 shadow-sm backdrop-blur-sm transition-colors"
            >
              <span>List View</span>
              <ArrowRight className="w-3.5 h-3.5 text-emerald-600" />
            </Link>
          </div>
        </main>

        {/* Mobile Bottom Sheet */}
        <div
          className={`md:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#161B18] border-t border-[#252E27] rounded-t-2xl transition-all duration-200 flex flex-col ${
            isMobileSheetOpen ? "h-[62vh]" : "h-15"
          }`}
        >
          <button
            type="button"
            onClick={() => setIsMobileSheetOpen((prev) => !prev)}
            className="w-full py-2.5 px-4 flex flex-col items-center justify-center shrink-0 cursor-pointer"
          >
            <div className="w-10 h-1 bg-[#323E35] rounded-full mb-1.5" />
            <div className="w-full flex items-center justify-between text-xs font-semibold text-[#F3F4EF]">
              <span className="tabular-nums">{filteredItems.length} Items in Sylhet</span>
              <span className="text-[#45B58A] flex items-center gap-1 text-[11px] font-medium">
                {isMobileSheetOpen ? (
                  <>
                    <span>Collapse</span>
                    <ChevronDown className="w-3.5 h-3.5" />
                  </>
                ) : (
                  <>
                    <span>Browse List</span>
                    <ChevronUp className="w-3.5 h-3.5" />
                  </>
                )}
              </span>
            </div>
          </button>

          {isMobileSheetOpen && (
            <div className="flex-1 overflow-y-auto p-3 space-y-2 border-t border-[#252E27]">
              {filteredItems.map((item) => {
                const isLost = (item.type || item.reportType) === "lost";
                const isFocused = (item._id || item.id) === focusedItemId;
                const rawUrl =
                  (item.imageUrls && item.imageUrls[0]) ||
                  (item.images && item.images[0]?.previewUrl) ||
                  null;
                const imageUrl = resolveImageUrl(rawUrl);
                const locZone = formatLocationName(
                  item.location?.campusZone || item.campusLocation
                );

                return (
                  <div
                    key={item._id || item.id}
                    onClick={() => {
                      setFocusedItemId(item._id || item.id);
                      setIsMobileSheetOpen(false);
                    }}
                    className={`p-2.5 rounded-xl transition-colors cursor-pointer flex gap-3 border ${
                      isFocused
                        ? "bg-[#1C231E] border-[#45B58A]/60"
                        : "bg-[#101311] border-[#252E27]"
                    }`}
                  >
                    <div className="w-12 h-12 rounded-lg overflow-hidden bg-[#161B18] shrink-0 border border-[#252E27] flex items-center justify-center">
                      <SafeItemImage
                        src={imageUrl}
                        alt={item.title}
                        className="w-full h-full object-cover"
                        fallback={<Compass className="w-4 h-4 text-[#45B58A]" />}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span
                          className={`font-semibold ${
                            isLost ? "text-amber-400" : "text-[#45B58A]"
                          }`}
                        >
                          {isLost ? "Lost" : "Found"}
                        </span>
                        <span className="text-[10px] text-[#6D7870] tabular-nums">
                          {formatReportDate(item.dateTime)}
                        </span>
                      </div>
                      <h4 className="text-xs font-semibold text-[#F3F4EF] truncate mt-0.5">
                        {cleanItemTitle(item.title)}
                      </h4>
                      <p className="text-[11px] text-[#9AA49C] truncate mt-0.5">
                        {locZone}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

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
