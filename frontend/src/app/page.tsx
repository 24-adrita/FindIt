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
import HeroMatchPreview from "../components/HeroMatchPreview";
import Footer from "../components/Footer";
import { useAuth } from "../context/AuthContext";
import { SAMPLE_CAMPUS_ITEMS } from "../data/sampleItems";
import { StoredItemReport, ReportType } from "../types/item";
import { fetchItems } from "../services/api";
import {
  PlusCircle,
  ShieldCheck,
} from "lucide-react";

export default function Home() {
  const { user } = useAuth();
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

  const [activeTab, setActiveTab] = useState<"feed" | "report" | "admin">("feed");
  const [reportFormType, setReportFormType] = useState<ReportType>("lost");
  const [feedViewMode, setFeedViewMode] = useState<"grid" | "map">("grid");

  const [heroCategory, setHeroCategory] = useState("all");
  const [feedTypeFilter, setFeedTypeFilter] = useState<"all" | "lost" | "found">("all");
  const [heroSearch, setHeroSearch] = useState("");
  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const reportParam = params.get("report");
    if (reportParam === "lost" || reportParam === "found") {
      const timer = window.setTimeout(() => {
        setReportFormType(reportParam);
        setActiveTab("report");
      }, 0);
      return () => window.clearTimeout(timer);
    }
  }, []);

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
    let ignore = false;
    fetchItems()
      .then((dbItems) => {
        if (!ignore) {
          if (dbItems && dbItems.length > 0) {
            setItems(dbItems);
          }
          setIsLive(true);
        }
      })
      .catch((err: unknown) => {
        if (!ignore) {
          const message =
            err instanceof Error ? err.message : "Failed to connect to backend server.";
          setError(message);
          setIsLive(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, []);

  const handleReportCreated = (newReport: StoredItemReport) => {
    setItems((prev) => [newReport, ...prev]);
    setIsLive(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const scrollToSection = (id: string) => {
    if (id === "report-form") {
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
      const targetId = id === "map" || id === "map-view" ? "recent-items" : id;
      const el = document.getElementById(targetId);
      if (el) {
        el.scrollIntoView({ behavior: "smooth" });
      } else {
        contentRef.current?.scrollIntoView({ behavior: "smooth" });
      }
    }, 80);
  };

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
    <div className="min-h-screen flex flex-col bg-[#F3F0EA] text-[#1E2420] selection:bg-[#E2F0E4] selection:text-[#0B2B1D]">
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

      {/* Editorial Hero Section with Animated Sylhet Backdrop */}
      {activeTab === "feed" && (
        <section className="relative overflow-hidden border-b border-[#DDD7CB] bg-[#18221D]">
          {/* Animated Full-Bleed Sylhet Background Photo & Atmospheric Overlay */}
          <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
            <img
              src="/images/sylhet_city_hero.jpg"
              alt=""
              className="w-full h-full object-cover object-center animate-hero-bg"
            />
            <div className="absolute inset-0 hero-backdrop-scrim" />
          </div>

          <div className="relative z-10 max-w-7xl mx-auto px-6 lg:px-12 py-12 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            {/* Left Editorial Copy */}
            <div className="lg:col-span-6 flex flex-col items-start gap-6">
              {/* Community Trust Indicator */}
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FAF8F4] border border-[#FAF8F4] shadow-md">
                <ShieldCheck className="w-4 h-4 text-[#245B45]" aria-hidden="true" />
                <span className="font-label text-[12px] leading-[16px] font-medium text-[#1E2420] tabular-nums">
                  Sylhet Network · {items.length} active reports · 94.2% AI match accuracy
                </span>
              </div>

              <h1 className="font-display text-[32px] leading-[38px] lg:text-[52px] lg:leading-[60px] font-semibold tracking-[-0.5px] text-[#F5F2EB] text-balance drop-shadow-xs">
                Lost Something?{" "}
                <span className="italic hero-italic-accent">
                  Let’s Find It.
                </span>
              </h1>

              <p className="font-body text-[16px] leading-[26px] hero-body-copy max-w-prose text-pretty">
                An intelligent lost and found platform connecting people across Sylhet with their belongings through AI-powered matching and trusted community reporting.
              </p>

              {/* Hero CTAs */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleOpenLostReport}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-[#245B45] text-[#F5F2EB] font-label text-[14px] font-medium hover:bg-[#1C4736] transition-colors duration-150 shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#18221D] cursor-pointer"
                >
                  <PlusCircle className="w-4 h-4" aria-hidden="true" />
                  <span>Report Lost Item</span>
                </button>

                <button
                  type="button"
                  onClick={handleOpenFoundReport}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#FAF8F4] text-[#1E2420] border border-[#FAF8F4] font-label text-[14px] font-medium hover:bg-[#ECE8DE] transition-colors duration-150 shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#18221D] cursor-pointer"
                >
                  <span>Report Found Item</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setFeedTypeFilter("found");
                    scrollToSection("recent-items");
                  }}
                  className="inline-flex items-center justify-center px-3 py-3 font-label text-[14px] font-medium hero-secondary-link transition-colors duration-150 cursor-pointer"
                >
                  Explore Found Items &rarr;
                </button>
              </div>

              {/* Editorial Trust Pillars */}
              <div className="grid grid-cols-3 gap-3 sm:gap-6 pt-5 hero-pillars-row w-full max-w-lg">
                <div className="flex flex-col gap-0.5">
                  <span className="font-headline text-[22px] sm:text-[32px] leading-[30px] sm:leading-[40px] font-semibold text-[#F5F2EB] tabular-nums whitespace-nowrap">
                    4.2 hrs
                  </span>
                  <span className="font-label text-[10px] sm:text-[12px] leading-[14px] font-medium uppercase tracking-wider hero-pillar-label">
                    Median recovery
                  </span>
                </div>
                <div className="flex flex-col gap-0.5">
                  <span className="font-headline text-[22px] sm:text-[32px] leading-[30px] sm:leading-[40px] font-semibold text-[#F5F2EB] tabular-nums whitespace-nowrap">
                    18 zones
                  </span>
                  <span className="font-label text-[10px] sm:text-[12px] leading-[14px] font-medium uppercase tracking-wider hero-pillar-label">
                    Verified desks
                  </span>
                </div>
                <div className="flex flex-col gap-0.5">
                  <span className="font-headline text-[22px] sm:text-[32px] leading-[30px] sm:leading-[40px] font-semibold text-[#F5F2EB] tabular-nums whitespace-nowrap">
                    100%
                  </span>
                  <span className="font-label text-[10px] sm:text-[12px] leading-[14px] font-medium uppercase tracking-wider hero-pillar-label">
                    Private checks
                  </span>
                </div>
              </div>
            </div>

            {/* Right Explainable AI Matching UI Preview */}
            <div className="lg:col-span-6">
              <HeroMatchPreview />
            </div>
          </div>
        </section>
      )}

      {/* 3-Step Interactive How It Works Section */}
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
      <main ref={contentRef} className="flex-1 py-10 lg:py-14 bg-[#F3F0EA]">
        <div className="max-w-7xl mx-auto px-6 lg:px-12 space-y-6">
          {activeTab === "feed" && (
            <div id="recent-items" className="page-enter">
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
              />
            </div>
          )}

          {activeTab === "report" && (
            <div id="report-form" className="page-enter space-y-4">
              <ItemUploadForm
                key={user?._id || "guest"}
                initialType={reportFormType}
                onReportCreated={handleReportCreated}
                onFindMatches={(item) => setSelectedLostItem(item)}
                onBackToFeed={() => {
                  setActiveTab("feed");
                  setTimeout(() => {
                    contentRef.current?.scrollIntoView({ behavior: "smooth" });
                  }, 80);
                }}
                onRequireAuth={() => {
                  setAuthModalTab("login");
                  setAuthModalOpen(true);
                }}
                onTypeChange={(type) => setReportFormType(type)}
              />
            </div>
          )}

          {activeTab === "admin" && user?.role === "admin" && (
            <div id="admin-preview" className="page-enter space-y-4">
              <div className="flex items-center justify-between p-4 bg-[#FAF8F4] text-[#1E2420] rounded-2xl border border-[#DDD7CB] shadow-xs">
                <div>
                  <h2 className="font-headline text-[20px] font-semibold text-[#1E2420]">
                    Verification &amp; Recovery Management Portal
                  </h2>
                  <p className="text-[12px] text-[#3F4742]">
                    Review incoming claims, inspect match confidence scores, and verify legitimate ownership.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab("feed")}
                  className="px-3.5 py-1.5 rounded-lg text-[12px] font-medium text-[#1E2420] bg-[#F3F0EA] border border-[#DDD7CB] hover:bg-[#ECE8DE] transition cursor-pointer"
                >
                  &larr; Back to Items Feed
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
