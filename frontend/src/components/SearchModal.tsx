"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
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
import { StoredItemReport, formatSylhetLocation } from "../types/item";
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

  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        setQuery("");
        setTypeFilter("all");
        setCategoryFilter("all");
        setSelectedIndex(0);
        inputRef.current?.focus();
      }, 20);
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

  const filterKey = `${query}|${typeFilter}|${categoryFilter}`;
  const [prevFilterKey, setPrevFilterKey] = useState(filterKey);
  if (filterKey !== prevFilterKey) {
    setPrevFilterKey(filterKey);
    setSelectedIndex(0);
  }

  const handleSelectItem = (item: StoredItemReport) => {
    const isLost = (item.type || item.reportType) === "lost";
    if (isLost && onFindMatches) {
      onFindMatches(item);
    } else if (!isLost && onClaimItem) {
      onClaimItem(item);
    } else {
      onApplySearch?.(query, typeFilter, categoryFilter);
    }
    onClose();
  };

  const handleSelectAllInFeed = () => {
    onApplySearch?.(query, typeFilter, categoryFilter);
    onClose();
  };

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
        if (filtered[selectedIndex]) {
          handleSelectItem(filtered[selectedIndex]);
        } else {
          handleSelectAllInFeed();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, filtered, selectedIndex, onClose]);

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
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Search lost and found items"
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-[#1E2420]/40 backdrop-blur-xs modal-backdrop-in"
    >
      <div className="fixed inset-0" onClick={onClose} />

      <div className="relative w-full max-w-xl bg-[#FAF8F4] border border-[#DDD7CB] rounded-2xl shadow-xl overflow-hidden z-10 flex flex-col max-h-[76vh] modal-panel-in">
        {/* Top Search Input */}
        <div className="flex items-center gap-3 px-4 sm:px-5 py-3.5 border-b border-[#DDD7CB] bg-[#FAF8F4]">
          <Search className="w-4 h-4 text-[#245B45] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search lost or found items in Sylhet..."
            className="w-full text-[14px] bg-transparent text-[#1E2420] placeholder:text-[#545D57] focus:outline-none"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="p-1 rounded-md text-[#545D57] hover:text-[#1E2420] hover:bg-[#ECE8DE] transition cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          ) : (
            <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-mono font-medium text-[#3F4742] bg-[#F3F0EA] border border-[#DDD7CB]">
              ESC
            </kbd>
          )}
        </div>

        {/* Type Switcher & Suggestions */}
        <div className="flex items-center justify-between gap-2 px-4 sm:px-5 py-2.5 border-b border-[#DDD7CB] bg-[#F3F0EA] text-[12px]">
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
                className={`px-2.5 py-1 rounded-md text-[12px] font-medium transition cursor-pointer ${
                  typeFilter === tab.id
                    ? "bg-[#FAF8F4] text-[#245B45] shadow-xs border border-[#DDD7CB]"
                    : "text-[#3F4742] hover:text-[#1E2420]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="hidden sm:flex items-center gap-1.5 text-[11px]">
            <span className="text-[#545D57] mr-1">Suggestions:</span>
            {quickChips.slice(0, 3).map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={() => setQuery(chip.query)}
                className="px-2 py-0.5 rounded-full bg-[#FAF8F4] hover:border-[#245B45] text-[#3F4742] hover:text-[#1E2420] border border-[#DDD7CB] transition cursor-pointer"
              >
                {chip.label}
              </button>
            ))}
          </div>
        </div>

        {/* Results */}
        <div ref={listRef} className="p-2 overflow-y-auto divide-y divide-[#DDD7CB] flex-1 bg-[#FAF8F4]">
          {!query.trim() ? (
            <div className="py-12 px-4 text-center space-y-3">
              <div className="w-10 h-10 rounded-xl bg-[#ECE8DE] border border-[#DDD7CB] flex items-center justify-center text-[#245B45] mx-auto">
                <Search className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <p className="text-[14px] font-semibold text-[#1E2420]">
                  Search lost or found items across Sylhet
                </p>
                <p className="text-[12px] text-[#3F4742] max-w-xs mx-auto">
                  Type an item title, category, or area (e.g. &ldquo;wallet&rdquo;, &ldquo;backpack&rdquo;, &ldquo;Amberkhana&rdquo;).
                </p>
              </div>

              <div className="pt-2 flex flex-wrap items-center justify-center gap-1.5 max-w-sm mx-auto">
                {quickChips.map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={() => setQuery(chip.query)}
                    className="px-3 py-1 rounded-full bg-[#F3F0EA] hover:bg-[#E2F0E4]/50 text-[#3F4742] hover:text-[#245B45] border border-[#DDD7CB] text-[12px] transition cursor-pointer"
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-12 px-4 text-center space-y-2">
              <Search className="w-6 h-6 text-[#545D57] mx-auto" />
              <p className="text-[14px] font-medium text-[#1E2420]">
                No items match &quot;{query}&quot;
              </p>
              <p className="text-[12px] text-[#3F4742]">
                Try searching for a different item name, color, or location like Amberkhana or Zindabazar.
              </p>
            </div>
          ) : (
            <>
              <div className="px-3 py-1.5 text-[11px] font-medium uppercase tracking-wider text-[#545D57] flex items-center justify-between">
                <span>Matching Reports</span>
                <span className="tabular-nums">{filtered.length} found</span>
              </div>

              {filtered.slice(0, 7).map((item, index) => {
                const isLost = (item.type || item.reportType) === "lost";
                const isSelected = selectedIndex === index;
                const rawUrl =
                  (item.imageUrls && item.imageUrls.length > 0 && item.imageUrls[0]) ||
                  (item.images && item.images.length > 0 && item.images[0].previewUrl) ||
                  null;
                const imageUrl = resolveImageUrl(rawUrl);
                const zone = formatSylhetLocation(
                  item.location?.campusZone || item.campusLocation
                );
                const dateStr = item.dateTime
                  ? String(item.dateTime).replace("T", " ").slice(5, 16)
                  : "Recent";

                return (
                  <div
                    key={item._id || item.id}
                    onMouseEnter={() => setSelectedIndex(index)}
                    onClick={() => handleSelectItem(item)}
                    className={`px-3 py-2.5 rounded-xl transition flex items-center justify-between gap-3 cursor-pointer ${
                      isSelected ? "bg-[#ECE8DE] text-[#1E2420]" : "hover:bg-[#F3F0EA] text-[#1E2420]"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-lg bg-[#ECE8DE] border border-[#DDD7CB] overflow-hidden shrink-0 flex items-center justify-center text-[#245B45]">
                        <SafeItemImage
                          src={imageUrl}
                          alt={item.title}
                          containerClassName="w-full h-full"
                          className="w-full h-full object-cover"
                          fallback={getCategoryIcon(item.category)}
                        />
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                              isLost ? "bg-[#B89B63]" : "bg-[#245B45]"
                            }`}
                          />
                          <h4 className="text-[13px] font-medium truncate text-[#1E2420]">
                            {item.title}
                          </h4>
                        </div>
                        <p className="text-[11px] text-[#3F4742] truncate">
                          {zone} &bull; {dateStr}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 flex items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                          isLost
                            ? "bg-[#F9EBD2] text-[#3B2804]"
                            : "bg-[#E2F0E4] text-[#0B2B1D]"
                        }`}
                      >
                        {isLost ? "Lost" : "Found"}
                      </span>

                      {isSelected && (
                        <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-mono text-[#3F4742] bg-[#FAF8F4] border border-[#DDD7CB]">
                          ↵
                        </kbd>
                      )}
                    </div>
                  </div>
                );
              })}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-2.5 border-t border-[#DDD7CB] bg-[#F3F0EA] flex items-center justify-between text-[11px] text-[#545D57]">
          <div className="hidden sm:flex items-center gap-3">
            <span className="flex items-center gap-1">
              <kbd className="px-1 py-0.5 rounded bg-[#FAF8F4] border border-[#DDD7CB] font-mono text-[9px] text-[#3F4742]">
                ↑↓
              </kbd>{" "}
              navigate
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-1 py-0.5 rounded bg-[#FAF8F4] border border-[#DDD7CB] font-mono text-[9px] text-[#3F4742]">
                ↵
              </kbd>{" "}
              select
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-1 py-0.5 rounded bg-[#FAF8F4] border border-[#DDD7CB] font-mono text-[9px] text-[#3F4742]">
                esc
              </kbd>{" "}
              close
            </span>
          </div>

          <button
            type="button"
            onClick={handleSelectAllInFeed}
            className="inline-flex items-center gap-1 text-[12px] font-medium text-[#245B45] hover:underline cursor-pointer ml-auto"
          >
            <span>View all in feed</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      </div>
    </div>
  );
}
