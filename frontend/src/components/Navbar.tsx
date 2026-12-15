"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Compass,
  Menu,
  X,
  Search,
  LogOut,
  User as UserIcon,
  ClipboardList,
  Shield,
  HelpCircle,
  MapPin,
  LayoutGrid,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import NotificationBell from "./NotificationBell";
import AuthModal from "./AuthModal";
import SearchModal from "./SearchModal";
import HowItWorksModal from "./HowItWorksModal";
import { fetchItems } from "../services/api";
import { StoredItemReport } from "../types/item";

interface NavbarProps {
  onOpenWeights?: () => void;
  onOpenProposal?: () => void;
  onOpenHowItWorks?: () => void;
  onNavigateSection?: (sectionId: string) => void;
  onOpenAuth?: (tab: "login" | "register") => void;
  onOpenSearch?: () => void;
}

export default function Navbar({
  onOpenHowItWorks,
  onNavigateSection,
  onOpenAuth,
  onOpenSearch,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [localAuthOpen, setLocalAuthOpen] = useState(false);
  const [localAuthTab, setLocalAuthTab] = useState<"login" | "register">("login");
  const [localSearchOpen, setLocalSearchOpen] = useState(false);
  const [localHowItWorksOpen, setLocalHowItWorksOpen] = useState(false);
  const [localItems, setLocalItems] = useState<StoredItemReport[]>([]);
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const handleOpenAuth = (tab: "login" | "register") => {
    if (onOpenAuth) {
      onOpenAuth(tab);
    } else {
      setLocalAuthTab(tab);
      setLocalAuthOpen(true);
    }
  };

  const handleOpenSearch = () => {
    if (onOpenSearch) {
      onOpenSearch();
    } else {
      setLocalSearchOpen(true);
      if (localItems.length === 0) {
        fetchItems()
          .then((data) => setLocalItems(data))
          .catch(() => {});
      }
    }
  };

  useEffect(() => {
    if (onOpenSearch) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setLocalSearchOpen((prev) => {
          const next = !prev;
          if (next && localItems.length === 0) {
            fetchItems()
              .then((data) => setLocalItems(data))
              .catch(() => {});
          }
          return next;
        });
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onOpenSearch, localItems.length]);

  const handleOpenHowItWorks = () => {
    setMobileMenuOpen(false);
    if (onOpenHowItWorks) {
      onOpenHowItWorks();
    } else {
      setLocalHowItWorksOpen(true);
    }
  };

  const scrollTo = (id: string) => {
    setMobileMenuOpen(false);
    if (pathname === "/" && onNavigateSection) {
      onNavigateSection(id);
    } else {
      router.push(`/#${id}`);
    }
  };
  void scrollTo;

  const navLinkClass = (isActive: boolean) =>
    `px-3 py-1.5 text-[13px] font-medium rounded-lg transition-colors whitespace-nowrap ${
      isActive
        ? "text-[#F3F4EF] bg-[#1C231E] border border-[#2D3830]"
        : "text-[#9AA49C] hover:text-[#F3F4EF] hover:bg-[#161B18] border border-transparent"
    }`;

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[#252E27] bg-[#101311]/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14 sm:h-15 gap-4">
          {/* Brand */}
          <Link href="/" className="flex items-center gap-2.5 shrink-0 group">
            <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#161B18] border border-[#252E27] text-[#45B58A] group-hover:border-[#45B58A]/50 transition-colors">
              <Compass className="w-4 h-4" />
            </span>
            <span className="font-display text-[17px] font-bold tracking-tight text-[#F3F4EF]">
              Find<span className="text-[#45B58A]">It</span>
            </span>
          </Link>

          {/* Desktop Primary Navigation */}
          <nav className="hidden md:flex items-center gap-1">
            <Link href="/explore" className={navLinkClass(pathname === "/explore")}>
              Explore
            </Link>

            <Link href="/map" className={navLinkClass(pathname === "/map")}>
              Map
            </Link>

            {user?.role !== "admin" && (
              <button
                type="button"
                onClick={handleOpenHowItWorks}
                className="px-3 py-1.5 text-[13px] font-medium text-[#9AA49C] hover:text-[#F3F4EF] hover:bg-[#161B18] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                How It Works
              </button>
            )}

            {user && user.role !== "admin" && (
              <Link href="/my-claims" className={navLinkClass(pathname === "/my-claims")}>
                My Claims
              </Link>
            )}

            {user?.role === "admin" && (
              <Link
                href="/admin"
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[13px] font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  pathname === "/admin"
                    ? "text-[#45B58A] bg-[#45B58A]/12 border border-[#45B58A]/35"
                    : "text-[#45B58A] hover:bg-[#45B58A]/10 border border-transparent"
                }`}
              >
                <Shield className="w-3.5 h-3.5" />
                Admin
              </Link>
            )}
          </nav>

          {/* Desktop Utility & Auth Cluster */}
          <div className="hidden sm:flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleOpenSearch}
              className="inline-flex items-center gap-2 px-2.5 py-1.5 text-xs text-[#9AA49C] hover:text-[#F3F4EF] bg-[#161B18] hover:bg-[#1C231E] border border-[#252E27] rounded-lg transition-colors cursor-pointer"
              title="Search items (Ctrl + K)"
              aria-label="Search"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden lg:inline text-[#6D7870] font-mono text-[11px]">⌘K</span>
            </button>

            {user ? (
              <div className="flex items-center gap-2">
                <NotificationBell />

                <div className="flex items-center gap-2 pl-2 pr-2.5 py-1 bg-[#161B18] border border-[#252E27] rounded-lg text-xs text-[#F3F4EF]">
                  {user.avatar ? (
                    <img
                      src={user.avatar}
                      alt={user.name}
                      className="w-5 h-5 rounded-full object-cover border border-[#323E35] shrink-0"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                      }}
                    />
                  ) : (
                    <span className="flex items-center justify-center w-5 h-5 rounded-full bg-[#1C231E] text-[#45B58A]">
                      <UserIcon className="w-3 h-3" />
                    </span>
                  )}
                  <span className="max-w-[140px] truncate font-medium">{user.name}</span>
                  {user.role === "admin" && (
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-[#45B58A]">
                      Admin
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={logout}
                  className="p-1.5 text-[#9AA49C] hover:text-rose-400 hover:bg-[#161B18] border border-transparent hover:border-[#252E27] rounded-lg transition-colors cursor-pointer"
                  title="Sign Out"
                  aria-label="Sign Out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleOpenAuth("login")}
                  className="px-3 py-1.5 text-[13px] font-medium text-[#9AA49C] hover:text-[#F3F4EF] hover:bg-[#161B18] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenAuth("register")}
                  className="px-3.5 py-1.5 text-[13px] font-semibold text-[#0D120F] bg-[#45B58A] hover:bg-[#4EC497] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  Create Account
                </button>
              </div>
            )}
          </div>

          {/* Mobile Controls */}
          <div className="flex items-center gap-1.5 md:hidden">
            <button
              type="button"
              onClick={handleOpenSearch}
              className="p-2 rounded-lg text-[#9AA49C] hover:text-[#F3F4EF] hover:bg-[#161B18] transition-colors cursor-pointer"
              aria-label="Search"
            >
              <Search className="w-4 h-4" />
            </button>
            {user && <NotificationBell />}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg text-[#9AA49C] hover:text-[#F3F4EF] hover:bg-[#161B18] transition-colors cursor-pointer"
              aria-label="Toggle mobile menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Dropdown Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[#252E27] bg-[#141815] px-4 py-3 space-y-1.5">
          <Link
            href="/explore"
            onClick={() => setMobileMenuOpen(false)}
            className={`flex items-center gap-2.5 px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
              pathname === "/explore"
                ? "text-[#F3F4EF] bg-[#1C231E]"
                : "text-[#9AA49C] hover:text-[#F3F4EF] hover:bg-[#161B18]"
            }`}
          >
            <LayoutGrid className="w-4 h-4 text-[#45B58A]" />
            Explore Items
          </Link>

          <Link
            href="/map"
            onClick={() => setMobileMenuOpen(false)}
            className={`flex items-center gap-2.5 px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
              pathname === "/map"
                ? "text-[#F3F4EF] bg-[#1C231E]"
                : "text-[#9AA49C] hover:text-[#F3F4EF] hover:bg-[#161B18]"
            }`}
          >
            <MapPin className="w-4 h-4 text-[#45B58A]" />
            Interactive Map
          </Link>

          {user?.role !== "admin" && (
            <button
              type="button"
              onClick={handleOpenHowItWorks}
              className="w-full flex items-center gap-2.5 px-3 py-2 text-sm font-medium text-[#9AA49C] hover:text-[#F3F4EF] hover:bg-[#161B18] rounded-lg text-left transition-colors cursor-pointer"
            >
              <HelpCircle className="w-4 h-4 text-[#9AA49C]" />
              How It Works
            </button>
          )}

          {user && user.role !== "admin" && (
            <Link
              href="/my-claims"
              onClick={() => setMobileMenuOpen(false)}
              className={`flex items-center gap-2.5 px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                pathname === "/my-claims"
                  ? "text-[#F3F4EF] bg-[#1C231E]"
                  : "text-[#9AA49C] hover:text-[#F3F4EF] hover:bg-[#161B18]"
              }`}
            >
              <ClipboardList className="w-4 h-4 text-[#45B58A]" />
              My Claims
            </Link>
          )}

          {user?.role === "admin" && (
            <Link
              href="/admin"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2 text-sm font-semibold text-[#45B58A] hover:bg-[#45B58A]/10 rounded-lg transition-colors"
            >
              <Shield className="w-4 h-4" />
              Admin Verification Portal
            </Link>
          )}

          {user ? (
            <div className="pt-2.5 mt-2 border-t border-[#252E27] flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#F3F4EF] truncate">{user.name}</p>
                <p className="text-[11px] text-[#6D7870] truncate">{user.email}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  logout();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-rose-400 bg-[#161B18] border border-[#252E27] rounded-lg cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          ) : (
            <div className="pt-2.5 mt-2 border-t border-[#252E27] flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleOpenAuth("login");
                }}
                className="flex-1 py-2 text-center text-xs font-medium text-[#F3F4EF] bg-[#161B18] hover:bg-[#1C231E] rounded-lg border border-[#252E27] cursor-pointer"
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleOpenAuth("register");
                }}
                className="flex-1 py-2 text-center text-xs font-semibold text-[#0D120F] bg-[#45B58A] hover:bg-[#4EC497] rounded-lg cursor-pointer"
              >
                Create Account
              </button>
            </div>
          )}
        </div>
      )}

      {!onOpenAuth && (
        <AuthModal
          isOpen={localAuthOpen}
          onClose={() => setLocalAuthOpen(false)}
          defaultTab={localAuthTab}
        />
      )}

      {!onOpenSearch && (
        <SearchModal
          isOpen={localSearchOpen}
          onClose={() => setLocalSearchOpen(false)}
          items={localItems}
          onApplySearch={(q) => {
            setLocalSearchOpen(false);
            router.push(`/explore?search=${encodeURIComponent(q)}`);
          }}
        />
      )}

      {!onOpenHowItWorks && (
        <HowItWorksModal
          isOpen={localHowItWorksOpen}
          onClose={() => setLocalHowItWorksOpen(false)}
          onBrowseFeed={() => {
            setLocalHowItWorksOpen(false);
            if (pathname === "/") {
              document.getElementById("recent-items")?.scrollIntoView({ behavior: "smooth" });
            } else {
              router.push("/explore");
            }
          }}
        />
      )}
    </header>
  );
}
