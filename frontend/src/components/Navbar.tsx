"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Menu,
  X,
  Search,
  LogOut,
  User as UserIcon,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import NotificationBell from "./NotificationBell";
import SearchModal from "./SearchModal";
import AuthModal from "./AuthModal";
import MatchesModal from "./MatchesModal";
import ClaimModal from "./ClaimModal";
import { SAMPLE_CAMPUS_ITEMS } from "../data/sampleItems";
import { StoredItemReport } from "../types/item";
import { fetchItems } from "../services/api";

interface NavbarProps {
  onOpenWeights?: () => void;
  onOpenProposal?: () => void;
  onOpenHowItWorks?: () => void;
  onNavigateSection?: (sectionId: string) => void;
  onOpenAuth?: (tab: "login" | "register") => void;
  onOpenSearch?: () => void;
}

export default function Navbar({
  onNavigateSection,
  onOpenAuth,
  onOpenSearch,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [internalSearchOpen, setInternalSearchOpen] = useState(false);
  const [searchItems, setSearchItems] = useState<StoredItemReport[]>(SAMPLE_CAMPUS_ITEMS);
  const [hasFetchedSearchItems, setHasFetchedSearchItems] = useState(false);
  const [internalAuthOpen, setInternalAuthOpen] = useState(false);
  const [internalAuthTab, setInternalAuthTab] = useState<"login" | "register">("login");
  const [searchMatchItem, setSearchMatchItem] = useState<StoredItemReport | null>(null);
  const [searchClaimItem, setSearchClaimItem] = useState<StoredItemReport | null>(null);

  const { user, isLoading: authLoading, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const handleSignOut = async () => {
    setMobileMenuOpen(false);
    await logout({ redirect: true });
  };

  const handleOpenSearch = () => {
    if (onOpenSearch) {
      onOpenSearch();
      return;
    }
    setInternalSearchOpen(true);
    if (!hasFetchedSearchItems) {
      setHasFetchedSearchItems(true);
      fetchItems()
        .then((data) => {
          if (data && data.length > 0) setSearchItems(data);
        })
        .catch(() => {
          // Keep local sample items fallback when offline
        });
    }
  };

  const handleOpenAuth = (tab: "login" | "register") => {
    if (onOpenAuth) {
      onOpenAuth(tab);
      return;
    }
    setInternalAuthTab(tab);
    setInternalAuthOpen(true);
  };

  // Fallback Ctrl+K / Cmd+K shortcut on pages without a custom SearchModal
  useEffect(() => {
    if (onOpenSearch) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setInternalSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onOpenSearch]);

  const scrollTo = (id: string) => {
    setMobileMenuOpen(false);
    if (pathname === "/" && onNavigateSection) {
      onNavigateSection(id);
    } else {
      router.push(`/#${id}`);
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-[#FAF8F4]/95 backdrop-blur-md border-b border-[#DDD7CB]">
      <div className="max-w-7xl mx-auto px-6 lg:px-12 py-3.5 flex items-center justify-between gap-4">
        {/* Brand Logo with Compass Icon + Sylhet Badge */}
        <div className="flex items-center gap-3 shrink-0">
          <Link
            href="/"
            className="flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#245B45] rounded-lg"
          >
            <span className="w-9 h-9 rounded-full bg-[#245B45] text-[#F5F2EB] flex items-center justify-center shrink-0">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.75" />
                <path
                  d="M15.8 8.2L13.6 13.6L8.2 15.8L10.4 10.4L15.8 8.2Z"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinejoin="round"
                />
                <circle cx="12" cy="12" r="1.25" fill="currentColor" />
              </svg>
            </span>
            <span className="font-headline text-[24px] leading-[32px] font-semibold text-[#1E2420] tracking-tight">
              Find<span className="italic text-[#245B45]">It</span>
            </span>
          </Link>

          <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#ECE8DE] border border-[#DDD7CB] text-[12px] leading-[14px] font-medium uppercase tracking-wider text-[#3F4742]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#245B45]" aria-hidden="true" />
            <span>Sylhet</span>
          </span>
        </div>

        {/* Primary Navigation Links (Desktop) */}
        <nav aria-label="Primary" className="hidden lg:flex items-center gap-8">
          <Link
            href="/explore"
            className={`font-label text-[14px] leading-[20px] font-medium py-1 transition-colors duration-150 whitespace-nowrap ${
              pathname === "/explore"
                ? "text-[#245B45] border-b-2 border-[#245B45]"
                : "text-[#3F4742] hover:text-[#1E2420]"
            }`}
          >
            Explore Items
          </Link>

          {user?.role !== "admin" && (
            <button
              type="button"
              onClick={() => scrollTo("how-it-works")}
              className="font-label text-[14px] leading-[20px] font-medium text-[#3F4742] hover:text-[#1E2420] py-1 transition-colors duration-150 cursor-pointer whitespace-nowrap"
            >
              How It Works
            </button>
          )}

          <Link
            href="/map"
            className={`font-label text-[14px] leading-[20px] font-medium py-1 transition-colors duration-150 whitespace-nowrap ${
              pathname === "/map"
                ? "text-[#245B45] border-b-2 border-[#245B45]"
                : "text-[#3F4742] hover:text-[#1E2420]"
            }`}
          >
            Map
          </Link>

          {user && user.role !== "admin" && (
            <Link
              href="/my-claims"
              className={`font-label text-[14px] leading-[20px] font-medium py-1 transition-colors duration-150 whitespace-nowrap ${
                pathname === "/my-claims"
                  ? "text-[#245B45] border-b-2 border-[#245B45]"
                  : "text-[#3F4742] hover:text-[#1E2420]"
              }`}
            >
              My Claims
            </Link>
          )}

          {user?.role === "admin" && (
            <Link
              href="/admin"
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg font-label text-[14px] leading-[20px] font-medium transition-colors duration-150 whitespace-nowrap ${
                pathname === "/admin"
                  ? "bg-[#E2F0E4] text-[#0B2B1D]"
                  : "bg-[#ECE8DE] text-[#245B45] hover:bg-[#E2F0E4]"
              }`}
            >
              <ShieldCheck className="w-4 h-4 text-[#245B45]" aria-hidden="true" />
              <span>Admin Dashboard</span>
            </Link>
          )}
        </nav>

        {/* Right Utilities & Auth Actions */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleOpenSearch}
            aria-label="Open quick search"
            title="Search items (Ctrl + K)"
            className="inline-flex items-center justify-center w-9 h-9 rounded-full text-[#3F4742] bg-[#FAF8F4] border border-[#DDD7CB] hover:text-[#1E2420] hover:bg-[#ECE8DE] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#245B45] cursor-pointer"
          >
            <Search className="w-4 h-4" aria-hidden="true" />
          </button>

          {authLoading ? (
            <div className="hidden md:flex items-center gap-2 pl-1" aria-hidden="true">
              <div className="w-24 h-9 rounded-lg bg-[#ECE8DE] animate-pulse" />
            </div>
          ) : user ? (
            <div className="flex items-center gap-2">
              <NotificationBell key={user._id || user.email} />

              <div className="hidden md:flex items-center gap-2 pl-2 pr-3 py-1 rounded-full bg-[#FAF8F4] border border-[#DDD7CB] h-9">
                {user.avatar ? (
                  <img
                    src={user.avatar}
                    alt={user.name}
                    className="w-5 h-5 rounded-full object-cover border border-[#DDD7CB] shrink-0"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <UserIcon className="w-4 h-4 text-[#245B45] shrink-0" aria-hidden="true" />
                )}
                <span className="font-label text-[12px] font-medium text-[#1E2420] max-w-[120px] truncate">
                  {user.name}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-[#E2F0E4] text-[#0B2B1D] font-label text-[11px] font-medium uppercase tracking-wider">
                  {user.role === "admin" ? "Admin" : "Member"}
                </span>
              </div>

              <button
                type="button"
                onClick={() => void handleSignOut()}
                title="Sign Out"
                aria-label="Sign Out"
                className="hidden sm:inline-flex items-center justify-center w-9 h-9 rounded-full text-[#464E49] bg-[#FAF8F4] border border-[#DDD7CB] hover:text-[#BA1A1A] hover:bg-[#FCE2DF] transition-colors duration-150 cursor-pointer"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <div className="hidden md:flex items-center gap-2 pl-1">
              <button
                type="button"
                onClick={() => handleOpenAuth("login")}
                className="inline-flex items-center justify-center h-9 px-4 rounded-lg bg-[#FAF8F4] text-[#1E2420] border border-[#DDD7CB] font-label text-[12px] font-medium hover:bg-[#ECE8DE] transition-colors duration-150 cursor-pointer whitespace-nowrap"
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => handleOpenAuth("register")}
                className="inline-flex items-center justify-center h-9 px-4 rounded-lg bg-[#245B45] text-[#F5F2EB] font-label text-[12px] font-medium hover:bg-[#1E2420] transition-colors duration-150 cursor-pointer whitespace-nowrap"
              >
                Get Started
              </button>
            </div>
          )}

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle navigation menu"
            className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[#DDD7CB] text-[#1E2420] bg-[#FAF8F4] hover:bg-[#ECE8DE] transition-colors duration-150 cursor-pointer"
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Menu className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-[#DDD7CB] bg-[#FAF8F4] px-6 py-4 flex flex-col gap-2 animate-slide-down">
          <Link
            href="/explore"
            onClick={() => setMobileMenuOpen(false)}
            className={`font-label text-[14px] font-medium py-2 transition-colors ${
              pathname === "/explore" ? "text-[#245B45]" : "text-[#3F4742] hover:text-[#1E2420]"
            }`}
          >
            Explore Items
          </Link>

          {user?.role !== "admin" && (
            <button
              type="button"
              onClick={() => scrollTo("how-it-works")}
              className="text-left font-label text-[14px] font-medium text-[#3F4742] hover:text-[#1E2420] py-2 cursor-pointer"
            >
              How It Works
            </button>
          )}

          <Link
            href="/map"
            onClick={() => setMobileMenuOpen(false)}
            className={`font-label text-[14px] font-medium py-2 transition-colors ${
              pathname === "/map" ? "text-[#245B45]" : "text-[#3F4742] hover:text-[#1E2420]"
            }`}
          >
            Map
          </Link>

          {user && user.role !== "admin" && (
            <Link
              href="/my-claims"
              onClick={() => setMobileMenuOpen(false)}
              className={`font-label text-[14px] font-medium py-2 transition-colors ${
                pathname === "/my-claims" ? "text-[#245B45]" : "text-[#3F4742] hover:text-[#1E2420]"
              }`}
            >
              My Claims
            </Link>
          )}

          {user?.role === "admin" && (
            <Link
              href="/admin"
              onClick={() => setMobileMenuOpen(false)}
              className="inline-flex items-center gap-2 font-label text-[14px] font-medium text-[#245B45] py-2"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Admin Dashboard</span>
            </Link>
          )}

          {user ? (
            <div className="pt-3 mt-1 border-t border-[#DDD7CB] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                {user.avatar ? (
                  <img
                    src={user.avatar}
                    alt={user.name}
                    className="w-7 h-7 rounded-full object-cover border border-[#DDD7CB] shrink-0"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-7 h-7 rounded-full bg-[#E2F0E4] text-[#245B45] flex items-center justify-center shrink-0">
                    <UserIcon className="w-3.5 h-3.5" />
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-[#1E2420] truncate">{user.name}</p>
                  <p className="text-[11px] font-medium uppercase text-[#245B45]">
                    {user.role === "admin" ? "Admin" : "Member"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="px-3 py-1.5 rounded-lg text-[12px] font-medium text-[#BA1A1A] bg-[#FCE2DF] border border-[#BA1A1A]/25 flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          ) : (
            <div className="pt-3 mt-1 border-t border-[#DDD7CB] flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleOpenAuth("login");
                }}
                className="flex-1 py-2 rounded-lg border border-[#DDD7CB] bg-[#FAF8F4] font-label text-[12px] font-medium text-[#1E2420] cursor-pointer"
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleOpenAuth("register");
                }}
                className="flex-1 py-2 rounded-lg bg-[#245B45] font-label text-[12px] font-medium text-[#F5F2EB] cursor-pointer"
              >
                Get Started
              </button>
            </div>
          )}
        </div>
      )}

      {!onOpenSearch && (
        <>
          <SearchModal
            isOpen={internalSearchOpen}
            onClose={() => setInternalSearchOpen(false)}
            items={searchItems}
            onFindMatches={(item) => setSearchMatchItem(item)}
            onClaimItem={(item) => setSearchClaimItem(item)}
            onApplySearch={(q) => {
              router.push(q ? `/explore?q=${encodeURIComponent(q)}` : "/explore");
            }}
          />
          <MatchesModal
            isOpen={!!searchMatchItem}
            onClose={() => setSearchMatchItem(null)}
            lostItem={searchMatchItem}
            onClaimCandidate={(candidate) => {
              setSearchMatchItem(null);
              const found =
                searchItems.find((i) => (i._id || i.id) === candidate.itemId) ||
                ({
                  id: candidate.itemId,
                  _id: candidate.itemId,
                  title: candidate.title,
                  description: candidate.explanation || "",
                  category: (candidate.category as StoredItemReport["category"]) || "other",
                  brand: candidate.brand,
                  primaryColor: candidate.primaryColor,
                  secondaryColor: "None",
                  campusLocation: candidate.campusZone,
                  specificLocation: candidate.campusZone,
                  dateTime: candidate.dateTime,
                  imageUrls: candidate.imageUrls || [],
                  images: [],
                  reportType: "found",
                  type: "found",
                  status: candidate.status || "open",
                  reporterName: "Sylhet Reporter",
                  contactEmail: "",
                  createdAt: candidate.dateTime || new Date().toISOString(),
                } as StoredItemReport);
              setSearchClaimItem(found);
            }}
          />
          <ClaimModal
            item={searchClaimItem}
            isOpen={!!searchClaimItem}
            onClose={() => setSearchClaimItem(null)}
          />
        </>
      )}

      {!onOpenAuth && (
        <AuthModal
          isOpen={internalAuthOpen}
          onClose={() => setInternalAuthOpen(false)}
          defaultTab={internalAuthTab}
        />
      )}
    </header>
  );
}
