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
import {
  StoredItemReport,
  CAMPUS_LOCATIONS,
  resolveCampusLocation,
  formatSylhetLocation,
} from "../../types/item";
import { fetchItems, resolveImageUrl } from "../../services/api";
import {
  MapPin,
  Search,
  Compass,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  X,
  Clock,
  List,
} from "lucide-react";

const DynamicLeafletMap = dynamic(() => import("./MapCanvas"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full bg-[#ECE8DE] flex flex-col items-center justify-center text-[#3F4742] gap-3">
      <div className="w-8 h-8 border-2 border-[#245B45]/20 border-t-[#245B45] rounded-full animate-spin" />
      <span className="text-[13px] font-medium text-[#3F4742]">Loading Sylhet map...</span>
    </div>
  ),
});

export default function MapPage() {
  const [items, setItems] = useState<StoredItemReport[]>(SAMPLE_CAMPUS_ITEMS);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState<"all" | "lost" | "found">("all");
  const [selectedZone, setSelectedZone] = useState<string>("all");
  const [focusedItemId, setFocusedItemId] = useState<string | null>(null);

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSheetOpen, setIsMobileSheetOpen] = useState(false);

  // Modals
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
    } catch (err: unknown) {
      console.warn("Using sample items for map:", err);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    fetchItems()
      .then((data) => {
        if (isMounted && data && data.length > 0) {
          setItems(data);
        }
      })
      .catch((err: unknown) => {
        console.warn("Using sample items for map:", err);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const formatLocationName = (locationIdOrName?: string) => {
    return formatSylhetLocation(locationIdOrName);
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
    const resolvedLoc = resolveCampusLocation(
      locZone,
      item.location?.specificLocation || item.specificLocation
    );

    if (selectedZone !== "all" && resolvedLoc.id !== selectedZone) {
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
    <div className="h-screen flex flex-col bg-[#F3F0EA] text-[#1E2420] selection:bg-[#E2F0E4] selection:text-[#0B2B1D] overflow-hidden">
      <Navbar
        onOpenWeights={() => setIsWeightsOpen(true)}
        onOpenAuth={(tab) => {
          setAuthModalTab(tab);
          setAuthModalOpen(true);
        }}
      />

      <div className="flex-1 flex overflow-hidden relative">
        {/* Desktop Sidebar */}
        <aside
          className={`hidden md:flex flex-col z-10 shrink-0 bg-[#FAF8F4] border-r border-[#DDD7CB] transition-all duration-200 relative ${
            isSidebarCollapsed ? "w-0 -translate-x-full overflow-hidden" : "w-[350px] lg:w-[370px]"
          }`}
        >
          {/* Header & Controls */}
          <div className="p-4 border-b border-[#DDD7CB] space-y-3 bg-[#ECE8DE]">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#245B45]" />
                <h1 className="font-title text-[13px] font-semibold uppercase tracking-wider text-[#1E2420]">
                  Sylhet Locations
                </h1>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-[#FAF8F4] border border-[#DDD7CB] font-label text-[12px] tabular-nums text-[#3F4742]">
                {filteredItems.length} Items
              </span>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#3F4742] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search items by name, zone..."
                className="w-full pl-8 pr-7 py-2 rounded-lg bg-[#FAF8F4] border border-[#DDD7CB] text-[13px] text-[#1E2420] placeholder:text-[#636C66] placeholder:opacity-100 focus:outline-none focus:border-[#245B45] focus:ring-2 focus:ring-[#245B45]/15 transition"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#545D57] hover:text-[#1E2420] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex p-1 rounded-lg bg-[#F3F0EA] border border-[#DDD7CB] text-[12px]">
                <button
                  type="button"
                  onClick={() => setFilterType("all")}
                  className={`px-2.5 py-1 rounded-md font-medium cursor-pointer tabular-nums transition ${
                    filterType === "all"
                      ? "bg-[#FAF8F4] text-[#1E2420] shadow-xs"
                      : "text-[#3F4742] hover:text-[#1E2420]"
                  }`}
                >
                  All ({items.length})
                </button>
                <button
                  type="button"
                  onClick={() => setFilterType("lost")}
                  className={`px-2.5 py-1 rounded-md font-medium cursor-pointer transition ${
                    filterType === "lost"
                      ? "bg-[#FAF8F4] text-[#996B1D] shadow-xs"
                      : "text-[#3F4742] hover:text-[#1E2420]"
                  }`}
                >
                  Lost
                </button>
                <button
                  type="button"
                  onClick={() => setFilterType("found")}
                  className={`px-2.5 py-1 rounded-md font-medium cursor-pointer transition ${
                    filterType === "found"
                      ? "bg-[#FAF8F4] text-[#245B45] shadow-xs"
                      : "text-[#3F4742] hover:text-[#1E2420]"
                  }`}
                >
                  Found
                </button>
              </div>

              <select
                value={selectedZone}
                onChange={(e) => setSelectedZone(e.target.value)}
                aria-label="Zone filter"
                className="px-2.5 py-1.5 rounded-lg bg-[#FAF8F4] border border-[#DDD7CB] text-[12px] text-[#1E2420] focus:outline-none focus:border-[#245B45] cursor-pointer max-w-[125px] truncate"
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

          {/* Scrollable Item Cards List */}
          <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
            {filteredItems.length === 0 ? (
              <div className="p-8 text-center text-[#3F4742] text-[13px] space-y-2">
                <Compass className="w-8 h-8 text-[#245B45] mx-auto" />
                <p>No mapped items match your current filter.</p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setFilterType("all");
                    setSelectedZone("all");
                  }}
                  className="text-[#245B45] font-medium hover:underline cursor-pointer"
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
                  <button
                    key={item._id || item.id}
                    type="button"
                    onClick={() => setFocusedItemId(item._id || item.id)}
                    className={`w-full text-left p-3 rounded-xl transition-colors duration-150 cursor-pointer flex items-center gap-3 ${
                      isFocused
                        ? "border-2 border-[#245B45] bg-[#E2F0E4]/30"
                        : "border border-[#DDD7CB] bg-[#FAF8F4] hover:border-[#245B45]/45"
                    }`}
                  >
                    <div className="w-14 h-14 rounded-lg overflow-hidden bg-[#ECE8DE] shrink-0 border border-[#DDD7CB] flex items-center justify-center">
                      {imageUrl ? (
                        <img
                          src={imageUrl}
                          alt={item.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Compass className="w-5 h-5 text-[#245B45]" />
                      )}
                    </div>

                    <div className="flex-1 min-w-0 flex flex-col gap-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`px-2 py-0.5 rounded-full font-label text-[11px] font-medium ${
                            isLost
                              ? "bg-[#F9EBD2] text-[#3B2804]"
                              : "bg-[#E2F0E4] text-[#0B2B1D]"
                          }`}
                        >
                          {isLost ? "Lost" : "Found"}
                        </span>
                        <span className="font-body text-[11px] text-[#545D57] tabular-nums flex items-center gap-1">
                          <Clock className="w-2.5 h-2.5" />
                          {dateLabel}
                        </span>
                      </div>
                      <p className="font-headline text-[15px] font-semibold text-[#1E2420] truncate mt-0.5">
                        {cleanItemTitle(item.title)}
                      </p>
                      <p className="font-body text-[12px] text-[#3F4742] truncate flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-[#245B45] shrink-0" />
                        <span className="truncate">{locZone}</span>
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Sidebar Collapse / Expand Toggle */}
        <button
          type="button"
          onClick={() => setIsSidebarCollapsed((prev) => !prev)}
          className="hidden md:flex absolute top-5 z-20 items-center justify-center w-6 h-9 rounded-r-lg bg-[#FAF8F4] border-y border-r border-[#DDD7CB] text-[#3F4742] hover:text-[#1E2420] transition-all cursor-pointer shadow-sm"
          style={{ left: isSidebarCollapsed ? "0px" : "350px" }}
          title={isSidebarCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
        >
          {isSidebarCollapsed ? (
            <ChevronRight className="w-4 h-4 text-[#245B45]" />
          ) : (
            <ChevronLeft className="w-4 h-4" />
          )}
        </button>

        {/* Right Interactive Map Canvas */}
        <main className="flex-1 h-full relative overflow-hidden bg-[#ECE8DE]">
          <DynamicLeafletMap
            items={filteredItems}
            focusedItemId={focusedItemId}
            onFindMatches={handleFindMatches}
            onClaimItem={handleClaimItem}
            selectedZone={selectedZone}
            onSelectZone={handleSelectZone}
          />

          {/* Floating View as List Pill */}
          <div className="absolute top-4 right-4 z-20">
            <Link
              href="/explore"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#FAF8F4] border border-[#DDD7CB] font-label text-[12px] font-medium text-[#1E2420] shadow-sm hover:bg-[#ECE8DE] transition"
            >
              <List className="w-3.5 h-3.5 text-[#245B45]" />
              <span>View as List</span>
            </Link>
          </div>
        </main>

        {/* Mobile Bottom Sheet */}
        <div
          className={`md:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#FAF8F4]/95 backdrop-blur-md border-t border-[#DDD7CB] rounded-t-2xl shadow-xl transition-all duration-200 flex flex-col ${
            isMobileSheetOpen ? "h-[62vh]" : "h-16"
          }`}
        >
          <button
            type="button"
            onClick={() => setIsMobileSheetOpen((prev) => !prev)}
            className="w-full py-2.5 px-4 flex flex-col items-center justify-center shrink-0 cursor-pointer"
          >
            <div className="w-10 h-1 bg-[#DDD7CB] rounded-full mb-1.5" />
            <div className="w-full flex items-center justify-between text-[12px] font-semibold text-[#1E2420]">
              <span className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#245B45]" />
                {filteredItems.length} Items in Sylhet
              </span>
              <span className="text-[#245B45] flex items-center gap-1 text-[11px]">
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
            <div className="flex-1 overflow-y-auto p-3 space-y-2 border-t border-[#DDD7CB]">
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
                    className={`p-2.5 rounded-xl transition cursor-pointer flex gap-3 ${
                      isFocused
                        ? "border-2 border-[#245B45] bg-[#E2F0E4]/30"
                        : "bg-[#FAF8F4] border border-[#DDD7CB]"
                    }`}
                  >
                    <div className="w-12 h-12 rounded-lg overflow-hidden bg-[#ECE8DE] shrink-0 border border-[#DDD7CB] flex items-center justify-center">
                      {imageUrl ? (
                        <img
                          src={imageUrl}
                          alt={item.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Compass className="w-4 h-4 text-[#245B45]" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${
                            isLost
                              ? "bg-[#F9EBD2] text-[#3B2804]"
                              : "bg-[#E2F0E4] text-[#0B2B1D]"
                          }`}
                        >
                          {isLost ? "Lost" : "Found"}
                        </span>
                        <span className="text-[11px] text-[#545D57]">
                          {formatReportDate(item.dateTime)}
                        </span>
                      </div>
                      <h4 className="font-headline text-[14px] font-semibold text-[#1E2420] truncate mt-0.5">
                        {cleanItemTitle(item.title)}
                      </h4>
                      <p className="text-[11px] text-[#3F4742] truncate flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-[#245B45] shrink-0" />
                        <span>{locZone}</span>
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
