"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import Navbar from "../components/Navbar";
import ItemUploadForm from "../components/ItemUploadForm";
import RecentItemsList from "../components/RecentItemsList";
import AdminPreview from "../components/AdminPreview";
import WeightsModal from "../components/WeightsModal";
import MatchesModal from "../components/MatchesModal";
import AuthModal from "../components/AuthModal";
import ClaimModal from "../components/ClaimModal";
import ProposalModal from "../components/ProposalModal";
import HowItWorksModal from "../components/HowItWorksModal";
import HowItWorksSection from "../components/HowItWorksSection";
import SearchModal from "../components/SearchModal";
import Footer from "../components/Footer";
import { SAMPLE_CAMPUS_ITEMS } from "../data/sampleItems";
import { StoredItemReport, ReportType, MatchCandidate, ItemCategory } from "../types/item";
import { fetchItems } from "../services/api";
import { ArrowLeft } from "lucide-react";

export default function Home() {
  const [items, setItems] = useState<StoredItemReport[]>(SAMPLE_CAMPUS_ITEMS);
  const [isWeightsOpen, setIsWeightsOpen] = useState(false);
  const [isHowItWorksOpen, setIsHowItWorksOpen] = useState(false);
  const [isProposalOpen, setIsProposalOpen] = useState(false);
  const [selectedLostItem, setSelectedLostItem] = useState<StoredItemReport | null>(null);
  const [claimItem, setClaimItem] = useState<StoredItemReport | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<"login" | "register">("login");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLive, setIsLive] = useState(false);

  // Active view tab: "feed" (items & map) | "report" (upload form) | "admin" (preview)
  const [activeTab, setActiveTab] = useState<"feed" | "report" | "admin">("feed");
  const [reportFormType, setReportFormType] = useState<ReportType>("lost");
  const [feedViewMode, setFeedViewMode] = useState<"grid" | "map">("grid");

  // Category & search filter sync with feed
  const [heroCategory, setHeroCategory] = useState("all");
  const [feedTypeFilter, setFeedTypeFilter] = useState<"all" | "lost" | "found">("all");
  const [heroSearch, setHeroSearch] = useState("");
  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);

  // Global Ctrl+K / Cmd+K listener to open Search modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsSearchModalOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const contentRef = useRef<HTMLDivElement>(null);

  const handleRefresh = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const dbItems = await fetchItems();
      if (dbItems && dbItems.length > 0) {
        setItems(dbItems);
      }
      setIsLive(true);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to connect to backend server.";
      setError(message);
      setIsLive(false);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchItems(undefined, { signal: controller.signal })
      .then((dbItems) => {
        if (!controller.signal.aborted) {
          if (dbItems && dbItems.length > 0) {
            setItems(dbItems);
          }
          setIsLive(true);
        }
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted || (err instanceof DOMException && err.name === "AbortError")) {
          return;
        }
        const message =
          err instanceof Error ? err.message : "Failed to connect to backend server.";
        setError(message);
        setIsLive(false);
      });

    return () => {
      controller.abort();
    };
  }, []);

  const handleReportCreated = (newReport: StoredItemReport) => {
    setItems((prev) => [newReport, ...prev]);
    setIsLive(true);
    setActiveTab("feed");
    setTimeout(() => {
      contentRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 100);
  };

  const scrollToSection = useCallback((id: string) => {
    if (id === "report-form" || id === "report-lost") {
      setReportFormType("lost");
      setActiveTab("report");
    } else if (id === "report-found") {
      setReportFormType("found");
      setActiveTab("report");
    } else if (id === "map" || id === "map-view") {
      setActiveTab("feed");
      setFeedViewMode("map");
    } else if (id === "recent-items") {
      setActiveTab("feed");
      setFeedViewMode("grid");
    } else if (id === "how-it-works") {
      setActiveTab("feed");
    } else if (id === "admin-preview") {
      setActiveTab("admin");
    }
    setTimeout(() => {
      const targetId =
        id === "map" || id === "map-view"
          ? "recent-items"
          : id === "report-lost" || id === "report-found"
          ? "report-form"
          : id;
      const el = document.getElementById(targetId);
      if (el) {
        el.scrollIntoView({ behavior: "smooth" });
      } else {
        contentRef.current?.scrollIntoView({ behavior: "smooth" });
      }
    }, 80);
  }, []);

  useEffect(() => {
    const applyHash = () => {
      const hash = window.location.hash.replace(/^#/, "");
      if (hash) {
        scrollToSection(hash);
      }
    };
    applyHash();
    window.addEventListener("hashchange", applyHash);
    return () => window.removeEventListener("hashchange", applyHash);
  }, [scrollToSection]);

  const handleOpenLostReport = () => {
    setReportFormType("lost");
    setActiveTab("report");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleOpenFoundReport = () => {
    setReportFormType("found");
    setActiveTab("report");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#101311] text-[#F3F4EF]">
      <Navbar
        onOpenWeights={() => setIsWeightsOpen(true)}
        onOpenHowItWorks={() => setIsHowItWorksOpen(true)}
        onOpenProposal={() => setIsProposalOpen(true)}
        onOpenSearch={() => setIsSearchModalOpen(true)}
        onNavigateSection={scrollToSection}
        onOpenAuth={(tab) => {
          setAuthModalTab(tab);
          setAuthModalOpen(true);
        }}
      />

      {/* Hero Section */}
      {activeTab === "feed" && (
        <section className="relative min-h-[540px] sm:min-h-[600px] lg:min-h-[calc(88vh-3.75rem)] flex flex-col justify-center overflow-hidden py-16 lg:py-24 border-b border-[#252E27]">
          <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
            <img
              src="/images/sylhet_city_hero.jpg"
              alt="Sylhet Keane Bridge Cityscape"
              className="w-full h-full object-cover object-center opacity-45"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#101311] via-[#101311]/70 to-[#101311]/55" />
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,#101311_88%)] opacity-80" />
          </div>

          <div className="relative z-10 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-5">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#45B58A] hero-word-reveal">
              Sylhet Civic Lost &amp; Found Network
            </p>

            <h1 className="font-display text-4xl sm:text-6xl lg:text-[4.25rem] font-bold tracking-tight leading-[1.06] text-balance text-[#F3F4EF]">
              <span className="hero-word-reveal">Lost it?</span>{" "}
              <span className="relative inline-block hero-findit-reveal group">
                <span className="hero-findit-shimmer inline-block transition-transform duration-200 group-hover:-translate-y-0.5">
                  FindIt.
                </span>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 210 14"
                  fill="none"
                  className="absolute left-0 -bottom-1.5 sm:-bottom-2 w-full h-3 sm:h-3.5 pointer-events-none"
                >
                  <path
                    d="M3 10.5C58 2.5 148 2 207 9.5"
                    stroke="#45B58A"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                    className="hero-findit-underline"
                  />
                </svg>
              </span>
            </h1>

            <p className="text-sm sm:text-base text-[#B6C0B8] max-w-lg mx-auto leading-relaxed hero-sub-reveal">
              Report lost or found belongings across Sylhet and discover verified AI-assisted matches.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-3 hero-cta-reveal">
              <button
                type="button"
                onClick={handleOpenFoundReport}
                className="linear-btn-primary px-6 py-3 rounded-xl text-sm cursor-pointer"
              >
                Report Found Item
              </button>
              <button
                type="button"
                onClick={handleOpenLostReport}
                className="linear-btn-secondary px-6 py-3 rounded-xl text-sm font-medium cursor-pointer"
              >
                Report Lost Item
              </button>
            </div>
          </div>
        </section>
      )}

      {/* How It Works Section */}
      {activeTab === "feed" && (
        <HowItWorksSection
          onOpenReport={(type) => {
            if (type === "lost") handleOpenLostReport();
            else handleOpenFoundReport();
          }}
          onExploreFeed={() => scrollToSection("recent-items")}
        />
      )}

      {/* Main Content Area */}
      <main ref={contentRef} className="flex-1 pb-20 pt-10 bg-[#101311]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          {activeTab === "feed" && (
            <div id="recent-items">
              <RecentItemsList
                items={items}
                isLoading={isLoading}
                error={error}
                onRefresh={handleRefresh}
                isLive={isLive}
                onFindMatches={(item) => setSelectedLostItem(item)}
                onClaimItem={(item) => setClaimItem(item)}
                externalSearch={heroSearch}
                externalCategory={heroCategory}
                externalType={feedTypeFilter}
                externalViewMode={feedViewMode}
                onViewModeChange={setFeedViewMode}
              />
            </div>
          )}

          {activeTab === "report" && (
            <div id="report-form" className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#252E27]">
                <div>
                  <h2 className="font-display text-xl font-bold text-[#F3F4EF]">
                    {reportFormType === "lost" ? "Report a Lost Item" : "Report a Found Item"}
                  </h2>
                  <p className="text-xs text-[#9AA49C] mt-0.5">
                    Provide accurate details to help match and verify ownership.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab("feed")}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium text-[#F3F4EF] bg-[#161B18] border border-[#252E27] hover:bg-[#1C231E] transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back to Feed
                </button>
              </div>

              <ItemUploadForm
                initialType={reportFormType}
                onReportCreated={handleReportCreated}
                onFindMatches={(item) => setSelectedLostItem(item)}
                onBackToFeed={() => scrollToSection("recent-items")}
                onRequireAuth={() => {
                  setAuthModalTab("login");
                  setAuthModalOpen(true);
                }}
                onTypeChange={(type) => setReportFormType(type)}
              />
            </div>
          )}

          {activeTab === "admin" && (
            <div id="admin-preview" className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#252E27]">
                <div>
                  <h2 className="font-display text-xl font-bold text-[#F3F4EF]">
                    Verification &amp; Recovery Architecture
                  </h2>
                  <p className="text-xs text-[#9AA49C] mt-0.5">
                    Review incoming claims, inspect match confidence scores, and verify ownership.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab("feed")}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium text-[#F3F4EF] bg-[#161B18] border border-[#252E27] hover:bg-[#1C231E] transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back to Feed
                </button>
              </div>

              <AdminPreview />
            </div>
          )}
        </div>
      </main>

      <WeightsModal isOpen={isWeightsOpen} onClose={() => setIsWeightsOpen(false)} />

      <HowItWorksModal
        isOpen={isHowItWorksOpen}
        onClose={() => setIsHowItWorksOpen(false)}
        onOpenReport={(type) => {
          if (type === "lost") handleOpenLostReport();
          else handleOpenFoundReport();
        }}
        onBrowseFeed={() => {
          setActiveTab("feed");
          setTimeout(() => {
            contentRef.current?.scrollIntoView({ behavior: "smooth" });
          }, 80);
        }}
      />

      <ProposalModal isOpen={isProposalOpen} onClose={() => setIsProposalOpen(false)} />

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

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        defaultTab={authModalTab}
      />

      <ClaimModal
        item={claimItem}
        isOpen={Boolean(claimItem)}
        onClose={() => setClaimItem(null)}
        onClaimSubmitted={() => {
          handleRefresh();
        }}
      />

      <SearchModal
        isOpen={isSearchModalOpen}
        onClose={() => setIsSearchModalOpen(false)}
        items={items}
        onFindMatches={(item) => setSelectedLostItem(item)}
        onClaimItem={(item) => setClaimItem(item)}
        onApplySearch={(query, type, cat) => {
          setHeroSearch(query);
          setFeedTypeFilter(type);
          setHeroCategory(cat);
          setActiveTab("feed");
          setFeedViewMode("grid");
          setTimeout(() => {
            document.getElementById("recent-items")?.scrollIntoView({ behavior: "smooth" });
          }, 60);
        }}
      />

      <Footer
        onOpenProposal={() => setIsProposalOpen(true)}
        onOpenWeights={() => setIsWeightsOpen(true)}
      />
    </div>
  );
}
