"use client";

import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import {
  Search,
  X,
  ArrowRight,
  Tag,
  Briefcase,
  Key,
  Smartphone,
  FileText,
} from "lucide-react";
import { StoredItemReport } from "../types/item";
import { resolveImageUrl } from "../services/api";
import SafeItemImage from "./SafeItemImage";

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: StoredItemReport[];
  onFindMatches?: (item: StoredItemReport) => void;
  onClaimItem?: (item: StoredItemReport) => void;
  onApplySearch?: (query: string, type: "all" | "lost" | "found", category: string) => void;
}

export default function SearchModal({
  isOpen,
  onClose,
  items,
  onFindMatches,
  onClaimItem,
  onApplySearch,
}: SearchModalProps) {
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | "lost" | "found">("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const [prevIsOpen, setPrevIsOpen] = useState(isOpen);
  if (isOpen !== prevIsOpen) {
    setPrevIsOpen(isOpen);
    if (isOpen) {
      setQuery("");
      setTypeFilter("all");
      setCategoryFilter("all");
      setSelectedIndex(0);
    }
  }

  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        inputRef.current?.focus();
      }, 40);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  const filtered = useMemo(() => {
    return items.filter((item) => {
      const itemType = (item.type || item.reportType || "lost").toLowerCase();
      const matchesType = typeFilter === "all" || itemType === typeFilter;
      const matchesCategory = categoryFilter === "all" || item.category === categoryFilter;

      const q = query.toLowerCase().trim();
      if (!q) return matchesType && matchesCategory;

      const locZone = item.location?.campusZone || item.campusLocation || "";
      const locSpot = item.location?.specificLocation || item.specificLocation || "";

      const matchesQuery =
        (item.title && item.title.toLowerCase().includes(q)) ||
        (item.description && item.description.toLowerCase().includes(q)) ||
        (item.brand && item.brand.toLowerCase().includes(q)) ||
        (item.primaryColor && item.primaryColor.toLowerCase().includes(q)) ||
        locZone.toLowerCase().includes(q) ||
        locSpot.toLowerCase().includes(q);

      return matchesType && matchesCategory && matchesQuery;
    });
  }, [items, query, typeFilter, categoryFilter]);

  const activeIndex = Math.min(selectedIndex, Math.max(0, filtered.length - 1));

  const handleSelectItem = useCallback(
    (item: StoredItemReport) => {
      const isLost = (item.type || item.reportType) === "lost";
      if (isLost && onFindMatches) {
        onFindMatches(item);
      } else if (!isLost && onClaimItem) {
        onClaimItem(item);
      } else {
        onApplySearch?.(query, typeFilter, categoryFilter);
      }
      onClose();
    },
    [onFindMatches, onClaimItem, onApplySearch, query, typeFilter, categoryFilter, onClose]
  );

  const handleSelectAllInFeed = useCallback(() => {
    onApplySearch?.(query, typeFilter, categoryFilter);
    onClose();
  }, [onApplySearch, query, typeFilter, categoryFilter, onClose]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;

      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIndex((prev) => (prev < filtered.length - 1 ? prev + 1 : prev));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex((prev) => (prev > 0 ? prev - 1 : 0));
      } else if (e.key === "Enter" && filtered.length > 0) {
        e.preventDefault();
        if (filtered[activeIndex]) {
          handleSelectItem(filtered[activeIndex]);
        } else {
          handleSelectAllInFeed();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, filtered, activeIndex, onClose, handleSelectItem, handleSelectAllInFeed]);

  if (!isOpen) return null;

  const getCategoryIcon = (cat?: string) => {
    switch (cat?.toLowerCase()) {
      case "electronics":
        return <Smartphone className="w-3.5 h-3.5" />;
      case "id_cards":
        return <FileText className="w-3.5 h-3.5" />;
      case "bags_wallets":
        return <Briefcase className="w-3.5 h-3.5" />;
      case "keys":
        return <Key className="w-3.5 h-3.5" />;
      default:
        return <Tag className="w-3.5 h-3.5" />;
    }
  };

  const quickChips = [
    { label: "Phones", query: "phone" },
    { label: "Wallets", query: "wallet" },
    { label: "Keys", query: "keys" },
    { label: "ID Cards", query: "id" },
    { label: "Amberkhana", query: "amberkhana" },
    { label: "Zindabazar", query: "zindabazar" },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-black/75 backdrop-blur-sm animate-fade-in">
      <div className="fixed inset-0" onClick={onClose} />

      <div className="relative w-full max-w-xl bg-[#161B18] border border-[#252E27] rounded-2xl overflow-hidden z-10 flex flex-col max-h-[76vh]">
        {/* Search Input */}
        <div className="flex items-center gap-3 px-4 sm:px-5 py-3.5 border-b border-[#252E27] bg-[#121614]">
          <Search className="w-4 h-4 text-[#45B58A] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search lost or found items in Sylhet..."
            className="w-full text-sm bg-transparent text-[#F3F4EF] placeholder:text-[#6D7870] focus:outline-none"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="p-1 rounded-md text-[#9AA49C] hover:text-[#F3F4EF] hover:bg-[#1C231E] transition-colors cursor-pointer"
              aria-label="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          ) : (
            <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-mono text-[#6D7870] bg-[#161B18] border border-[#252E27]">
              ESC
            </kbd>
          )}
        </div>

        {/* Segmented Type Filter & Suggestions */}
        <div className="flex items-center justify-between gap-2 px-4 sm:px-5 py-2.5 border-b border-[#252E27] bg-[#121614] text-xs">
          <div className="flex items-center gap-1">
            {(
              [
                { id: "all", label: "All" },
                { id: "lost", label: "Lost" },
                { id: "found", label: "Found" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTypeFilter(tab.id)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  typeFilter === tab.id
                    ? "bg-[#1C231E] text-[#45B58A] border border-[#38473C]"
                    : "text-[#9AA49C] hover:text-[#F3F4EF] border border-transparent"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="hidden sm:flex items-center gap-1 text-[11px]">
            <span className="text-[#6D7870] mr-1">Try:</span>
            {quickChips.slice(0, 3).map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={() => setQuery(chip.query)}
                className="px-2 py-0.5 rounded-md bg-[#161B18] hover:bg-[#1C231E] text-[#9AA49C] hover:text-[#F3F4EF] border border-[#252E27] transition-colors cursor-pointer"
              >
                {chip.label}
              </button>
            ))}
          </div>
        </div>

        {/* Results */}
        <div ref={listRef} className="p-2 overflow-y-auto divide-y divide-[#252E27]/70 flex-1">
          {!query.trim() ? (
            <div className="py-12 px-4 text-center space-y-3">
              <div className="w-10 h-10 rounded-xl bg-[#101311] border border-[#252E27] flex items-center justify-center text-[#45B58A] mx-auto">
                <Search className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <p className="text-xs sm:text-sm font-medium text-[#F3F4EF]">
                  Search lost or found items across Sylhet
                </p>
                <p className="text-xs text-[#9AA49C] max-w-xs mx-auto">
                  Type an item name, color, or landmark such as Amberkhana or Zindabazar.
                </p>
              </div>

              <div className="pt-2 flex flex-wrap items-center justify-center gap-1.5 max-w-sm mx-auto">
                {quickChips.map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={() => setQuery(chip.query)}
                    className="px-2.5 py-1 rounded-md bg-[#101311] hover:bg-[#1C231E] text-[#9AA49C] hover:text-[#F3F4EF] border border-[#252E27] hover:border-[#38473C] text-xs transition-colors cursor-pointer"
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-12 px-4 text-center space-y-2">
              <Search className="w-6 h-6 text-[#6D7870] mx-auto" />
              <p className="text-xs sm:text-sm font-medium text-[#F3F4EF]">
                No items match &ldquo;{query}&rdquo;
              </p>
              <p className="text-xs text-[#9AA49C]">
                Try a different keyword, color, or neighborhood name.
              </p>
            </div>
          ) : (
            <>
              <div className="px-3 py-1.5 text-[11px] font-medium text-[#6D7870] flex items-center justify-between tabular-nums">
                <span>Matching Reports</span>
                <span>{filtered.length} found</span>
              </div>

              {filtered.slice(0, 7).map((item, index) => {
                const isLost = (item.type || item.reportType) === "lost";
                const isSelected = activeIndex === index;
                const rawUrl =
                  (item.imageUrls && item.imageUrls.length > 0 && item.imageUrls[0]) ||
                  (item.images && item.images.length > 0 && item.images[0].previewUrl) ||
                  null;
                const imageUrl = resolveImageUrl(rawUrl);
                const zone = item.location?.campusZone || item.campusLocation || "Sylhet";
                const dateStr = item.dateTime
                  ? String(item.dateTime).replace("T", " ").slice(5, 16)
                  : "Recent";

                return (
                  <div
                    key={item._id || item.id}
                    onMouseEnter={() => setSelectedIndex(index)}
                    onClick={() => handleSelectItem(item)}
                    className={`px-3 py-2.5 rounded-lg transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                      isSelected ? "bg-[#1C231E] text-[#F3F4EF]" : "hover:bg-[#1C231E]/60 text-[#C7D0C8]"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-[#101311] border border-[#252E27] overflow-hidden shrink-0 flex items-center justify-center text-[#45B58A]">
                        <SafeItemImage
                          src={imageUrl}
                          alt={item.title}
                          className="w-full h-full object-cover"
                          fallback={getCategoryIcon(item.category)}
                        />
                      </div>

                      <div className="min-w-0">
                        <h4 className="text-xs sm:text-sm font-medium truncate text-[#F3F4EF]">
                          {item.title}
                        </h4>
                        <p className="text-[11px] text-[#9AA49C] truncate tabular-nums">
                          {zone} · {dateStr}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 flex items-center gap-2">
                      <span
                        className={`text-[11px] font-medium ${
                          isLost ? "text-amber-300" : "text-[#45B58A]"
                        }`}
                      >
                        {isLost ? "Lost" : "Found"}
                      </span>

                      {isSelected ? (
                        <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-mono text-[#9AA49C] bg-[#101311] border border-[#252E27]">
                          ↵
                        </kbd>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-2.5 border-t border-[#252E27] bg-[#121614] flex items-center justify-between text-[11px] text-[#6D7870]">
          <div className="hidden sm:flex items-center gap-3">
            <span className="flex items-center gap-1">
              <kbd className="px-1 rounded bg-[#161B18] border border-[#252E27] font-mono text-[10px] text-[#9AA49C]">
                ↑↓
              </kbd>{" "}
              navigate
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-1 rounded bg-[#161B18] border border-[#252E27] font-mono text-[10px] text-[#9AA49C]">
                ↵
              </kbd>{" "}
              select
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-1 rounded bg-[#161B18] border border-[#252E27] font-mono text-[10px] text-[#9AA49C]">
                esc
              </kbd>{" "}
              close
            </span>
          </div>

          <button
            type="button"
            onClick={handleSelectAllInFeed}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-[#45B58A] hover:underline cursor-pointer ml-auto"
          >
            <span>View all in feed</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      </div>
    </div>
  );
}
