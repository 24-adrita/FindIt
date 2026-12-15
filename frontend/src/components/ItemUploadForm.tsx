"use client";

import React, { useState, useRef, DragEvent, ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import {
  Upload,
  Image as ImageIcon,
  X,
  AlertCircle,
  CheckCircle2,
  MapPin,
  Sparkles,
  Info,
  Tag,
  Shield,
  User,
  FileText,
  ArrowRight,
  ArrowLeft,
  RefreshCw,
} from "lucide-react";
import {
  ReportType,
  ItemCategory,
  UploadedImage,
  CAMPUS_LOCATIONS,
  ITEM_CATEGORIES,
  COMMON_COLORS,
  StoredItemReport,
} from "../types/item";
import { submitItemReport, generateVerificationChallenges } from "../services/api";
import { useAuth } from "../context/AuthContext";

interface ItemUploadFormProps {
  onReportCreated?: (report: StoredItemReport) => void;
  onFindMatches?: (report: StoredItemReport) => void;
  onRequireAuth?: () => void;
  initialType?: ReportType;
  onBackToFeed?: () => void;
  onTypeChange?: (type: ReportType) => void;
}

export default function ItemUploadForm({
  onReportCreated,
  onFindMatches,
  onRequireAuth,
  initialType = "lost",
  onBackToFeed,
  onTypeChange,
}: ItemUploadFormProps) {
  const { user, token } = useAuth();
  const router = useRouter();
  const [reportType, setReportType] = useState<ReportType>(initialType);
  const [prevInitialType, setPrevInitialType] = useState(initialType);
  if (initialType !== prevInitialType) {
    setPrevInitialType(initialType);
    setReportType(initialType);
  }
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<ItemCategory>("electronics");
  const [brand, setBrand] = useState("");
  const [primaryColor, setPrimaryColor] = useState("Black");
  const [secondaryColor] = useState("None");
  const [campusLocation, setCampusLocation] = useState(CAMPUS_LOCATIONS[0].id);
  const [specificLocation, setSpecificLocation] = useState("");
  const [dateTime, setDateTime] = useState("");
  const [description, setDescription] = useState("");
  const [uniqueMarks, setUniqueMarks] = useState("");
  const [secretVerificationHint, setSecretVerificationHint] = useState("");
  const [reporterName, setReporterName] = useState(user?.name || "");
  const [studentId, setStudentId] = useState(user?.studentId || "");
  const [contactEmail, setContactEmail] = useState(user?.email || "");
  const [contactPhone, setContactPhone] = useState(user?.phone || "");
  const [consentPrivacy, setConsentPrivacy] = useState(true);

  const [isGeneratingChallenge, setIsGeneratingChallenge] = useState(false);
  const [challengeSuggestions, setChallengeSuggestions] = useState<string[]>([]);

  const [prevUser, setPrevUser] = useState(user);
  if (user !== prevUser) {
    setPrevUser(user);
    if (user) {
      if (!reporterName && user.name) setReporterName(user.name);
      if (!studentId && user.studentId) setStudentId(user.studentId);
      if (!contactEmail && user.email) setContactEmail(user.email);
      if (!contactPhone && user.phone) setContactPhone(user.phone);
    }
  }

  const [images, setImages] = useState<UploadedImage[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionStep, setSubmissionStep] = useState<string>("");
  const [submittedReport, setSubmittedReport] = useState<StoredItemReport | null>(null);
  const [formErrors, setFormErrors] = useState<{ [key: string]: string }>({});
  const [serverError, setServerError] = useState<string | null>(null);

  const handleGenerateChallenges = async () => {
    if (!title.trim() && !description.trim()) {
      setUploadError("Please enter an item title or description first so suggestions can be tailored.");
      return;
    }
    setIsGeneratingChallenge(true);
    setUploadError(null);
    try {
      const res = await generateVerificationChallenges({
        title,
        description,
        category,
        brand,
        uniqueMarks,
      });
      if (res.challenges && res.challenges.length > 0) {
        setChallengeSuggestions(res.challenges);
      }
    } catch (err: unknown) {
      console.warn("Failed to generate challenge questions:", err);
    } finally {
      setIsGeneratingChallenge(false);
    }
  };

  const handleFiles = (files: FileList | null) => {
    if (!files) return;
    setUploadError(null);

    const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/jpg"];
    const maxSizeBytes = 5 * 1024 * 1024;
    const maxImages = 4;

    if (images.length + files.length > maxImages) {
      setUploadError(`You can upload a maximum of ${maxImages} images.`);
      return;
    }

    const newUploaded: UploadedImage[] = [];

    Array.from(files).forEach((file) => {
      if (!allowedTypes.includes(file.type)) {
        setUploadError(`"${file.name}" is not a supported format (JPG, PNG, WebP).`);
        return;
      }
      if (file.size > maxSizeBytes) {
        setUploadError(`"${file.name}" exceeds the 5MB size limit.`);
        return;
      }

      const previewUrl = URL.createObjectURL(file);
      newUploaded.push({
        id: `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
        name: file.name,
        size: file.size,
        previewUrl,
        file,
      });
    });

    setImages((prev) => [...prev, ...newUploaded]);
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    handleFiles(e.dataTransfer.files);
  };

  const handleFileInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    handleFiles(e.target.files);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const removeImage = (id: string) => {
    setImages((prev) => {
      const target = prev.find((img) => img.id === id);
      if (target && target.previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((img) => img.id !== id);
    });
  };

  const setQuickTime = (type: "now" | "today" | "yesterday") => {
    const d = new Date();
    if (type === "yesterday") {
      d.setDate(d.getDate() - 1);
    }
    setDateTime(d.toISOString().slice(0, 16));
  };

  const validateForm = () => {
    const errors: { [key: string]: string } = {};

    if (!title.trim()) {
      errors.title = "Please enter an item title or headline.";
    } else if (title.trim().length < 3) {
      errors.title = "Item title must be at least 3 characters.";
    }

    if (!description.trim()) {
      errors.description = "Please provide a detailed description to assist matching.";
    } else if (description.trim().length < 15) {
      errors.description = "Description should be at least 15 characters for accurate matching.";
    }

    if (!specificLocation.trim()) {
      errors.specificLocation = "Please specify a room, desk, landmark, or specific spot.";
    }

    if (!reporterName.trim()) {
      errors.reporterName = "Please provide your name.";
    }

    if (!contactEmail.trim()) {
      errors.contactEmail = "Please provide your contact email.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)) {
      errors.contactEmail = "Please enter a valid email address.";
    }

    setFormErrors(errors);
    return errors;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const errors = validateForm();
    const errorKeys = Object.keys(errors);
    if (errorKeys.length > 0) {
      const el = document.getElementById(errorKeys[0]);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    if (!token) {
      setServerError("Please sign in or register an account before submitting a report.");
      if (onRequireAuth) {
        onRequireAuth();
      }
      return;
    }

    setIsSubmitting(true);
    setServerError(null);

    try {
      setSubmissionStep("Preparing report & images...");
      const formData = new FormData();
      formData.append("type", reportType);
      formData.append("title", title.trim());
      formData.append("category", category);
      formData.append("brand", brand.trim());
      formData.append("primaryColor", primaryColor);
      formData.append("secondaryColor", secondaryColor);
      formData.append("campusLocation", campusLocation);
      formData.append("specificLocation", specificLocation.trim());
      formData.append("dateTime", dateTime || new Date().toISOString().slice(0, 16));
      formData.append("description", description.trim());
      formData.append("uniqueMarks", uniqueMarks.trim());
      formData.append("secretVerificationDetail", secretVerificationHint.trim());
      formData.append("submitterName", reporterName.trim());
      formData.append("submitterStudentId", studentId.trim());
      formData.append("submitterEmail", contactEmail.trim());
      formData.append("submitterPhone", contactPhone.trim());

      images.forEach((img) => {
        if (img.file) {
          formData.append("images", img.file);
        }
      });

      setSubmissionStep(
        images.length > 0
          ? `Uploading ${images.length} photo(s) & saving report...`
          : "Saving report..."
      );

      const savedReport = await submitItemReport(formData, token);

      setIsSubmitting(false);
      setSubmittedReport(savedReport);

      setTitle("");
      setBrand("");
      setSpecificLocation("");
      setDescription("");
      setUniqueMarks("");
      setSecretVerificationHint("");
      setImages([]);
      setFormErrors({});
      setServerError(null);

      if (onReportCreated) {
        onReportCreated(savedReport);
      }
    } catch (err: unknown) {
      console.error("Submission failed:", err);
      setIsSubmitting(false);
      const message =
        err instanceof Error
          ? err.message
          : "Could not submit your report. Please check your connection and try again.";
      setServerError(message);
    }
  };

  const resetForm = () => {
    setSubmittedReport(null);
    setServerError(null);
    setTitle("");
    setBrand("");
    setSpecificLocation("");
    setDescription("");
    setUniqueMarks("");
    setSecretVerificationHint("");
    setImages([]);
    setFormErrors({});
  };

  const isLost = reportType === "lost";
  const inputBase =
    "w-full px-3.5 py-2.5 rounded-lg border border-[#252E27] bg-[#101311] text-sm text-[#F3F4EF] placeholder:text-[#6D7870] focus:outline-none focus:border-[#45B58A] transition-colors";

  return (
    <div id="report-form" className="w-full max-w-4xl mx-auto text-[#F3F4EF]">
      {/* Success Receipt */}
      {submittedReport && (
        <div className="mb-8 p-6 sm:p-7 rounded-2xl bg-[#161B18] border border-[#45B58A]/50">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-xl bg-[#45B58A]/12 text-[#45B58A] border border-[#45B58A]/25 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span className="text-xs font-medium text-[#45B58A]">
                    Report registered
                  </span>
                  <h3 className="font-display text-xl sm:text-2xl font-semibold text-[#F3F4EF] mt-0.5 tabular-nums">
                    {submittedReport.reportType === "lost" ? "Lost Item Report" : "Found Item Report"} #{submittedReport.id}
                  </h3>
                </div>
                <div className="sm:text-right">
                  <span className="text-[11px] text-[#6D7870] block">Tracking ID</span>
                  <span className="text-xs font-mono font-medium text-[#45B58A] bg-[#101311] px-2.5 py-1 rounded-md border border-[#252E27] inline-block mt-0.5 tabular-nums">
                    {submittedReport.id}
                  </span>
                </div>
              </div>

              <div className="mt-4 p-4 rounded-xl bg-[#101311] border border-[#252E27] grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
                <div>
                  <span className="text-xs text-[#6D7870] block">Item Title</span>
                  <p className="font-medium text-[#F3F4EF] mt-0.5 truncate">{submittedReport.title}</p>
                </div>
                <div>
                  <span className="text-xs text-[#6D7870] block">Category</span>
                  <p className="font-medium text-[#F3F4EF] capitalize mt-0.5">
                    {submittedReport.category.replace("_", " ")}
                  </p>
                </div>
                <div>
                  <span className="text-xs text-[#6D7870] block">Sylhet Hub</span>
                  <p className="font-medium text-[#F3F4EF] mt-0.5 truncate">
                    {CAMPUS_LOCATIONS.find((l) => l.id === submittedReport.campusLocation)?.name ||
                      submittedReport.campusLocation}
                  </p>
                </div>
              </div>

              <div className="mt-4 p-3.5 rounded-xl bg-[#101311] border border-[#252E27] text-xs text-[#9AA49C] flex items-start gap-2.5">
                <Sparkles className="w-4 h-4 text-[#45B58A] shrink-0 mt-0.5" />
                <div>
                  <span className="font-medium text-[#F3F4EF]">Matching index updated:</span>{" "}
                  {submittedReport.images.length > 0
                    ? `Visual and text features extracted from ${submittedReport.images.length} photo(s) and item description for automatic matching.`
                    : "No photos provided. Text description and attributes are indexed for semantic matching."}
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                {submittedReport.reportType === "lost" && onFindMatches && (
                  <button
                    type="button"
                    onClick={() => onFindMatches(submittedReport)}
                    className="px-4 py-2 rounded-lg text-sm font-semibold text-[#0D120F] bg-[#45B58A] hover:bg-[#3CA37C] transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>View AI Matches</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-4 py-2 rounded-lg text-sm font-medium text-[#9AA49C] bg-[#101311] border border-[#252E27] hover:text-[#F3F4EF] hover:border-[#38473C] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Submit Another
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (onBackToFeed) {
                      onBackToFeed();
                    } else {
                      router.push("/#recent-items");
                    }
                  }}
                  className="px-4 py-2 rounded-lg text-sm font-medium text-[#F3F4EF] bg-[#1C231E] border border-[#252E27] hover:border-[#38473C] transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <span>View Feed</span>
                  <ArrowRight className="w-4 h-4 text-[#9AA49C]" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Upload Form Container */}
      <div className="bg-[#161B18] rounded-2xl border border-[#252E27] overflow-hidden text-[#F3F4EF]">
        {/* Header & Lost/Found Mode Switcher */}
        <div className="p-6 sm:p-8 bg-[#121614] border-b border-[#252E27]">
          {onBackToFeed && (
            <div className="mb-4">
              <button
                type="button"
                onClick={onBackToFeed}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9AA49C] hover:text-[#F3F4EF] transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Feed</span>
              </button>
            </div>
          )}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="text-xs font-medium text-[#45B58A]">
                Sylhet Recovery Intake
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight mt-1 text-[#F3F4EF]">
                {isLost ? "Report a Lost Item" : "Report a Found Item"}
              </h2>
              <p className="text-sm text-[#9AA49C] mt-1 max-w-xl">
                {isLost
                  ? "Describe what you lost so our matching engine can compare photos and details against found items across Sylhet."
                  : "Register an item you found in Sylhet so the owner can locate and verify ownership safely."}
              </p>
            </div>

            <div className="bg-[#101311] p-1 rounded-xl flex items-center border border-[#252E27] self-start sm:self-center shrink-0">
              <button
                type="button"
                onClick={() => {
                  setReportType("lost");
                  onTypeChange?.("lost");
                }}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  isLost
                    ? "bg-[#1C231E] text-[#F3F4EF] border border-[#38473C]"
                    : "text-[#9AA49C] hover:text-[#F3F4EF] border border-transparent"
                }`}
              >
                Lost Item
              </button>
              <button
                type="button"
                onClick={() => {
                  setReportType("found");
                  onTypeChange?.("found");
                }}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  !isLost
                    ? "bg-[#45B58A] text-[#0D120F]"
                    : "text-[#9AA49C] hover:text-[#F3F4EF]"
                }`}
              >
                Found Item
              </button>
            </div>
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-8">
          {/* 01. Item Details */}
          <section>
            <div className="flex items-center gap-2 pb-3 mb-4 border-b border-[#252E27]">
              <Tag className="w-4 h-4 text-[#45B58A]" />
              <h3 className="font-display text-base font-semibold text-[#F3F4EF]">
                01. Item Details
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label htmlFor="title" className="block text-xs font-medium text-[#9AA49C] mb-1.5">
                  Item Title / Headline <span className="text-[#45B58A]">*</span>
                </label>
                <input
                  id="title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={
                    isLost
                      ? "e.g., Space Grey MacBook Air M2 with sticker"
                      : "e.g., Set of keys with black Honda fob"
                  }
                  className={`${inputBase} ${formErrors.title ? "border-rose-500/80 bg-rose-950/15" : ""}`}
                />
                {formErrors.title && (
                  <p className="mt-1.5 text-xs text-rose-400 flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    {formErrors.title}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-[#9AA49C] mb-1.5">
                  Category <span className="text-[#45B58A]">*</span>
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ItemCategory)}
                  className={inputBase}
                >
                  {ITEM_CATEGORIES.map((cat) => (
                    <option key={cat.id} value={cat.id} className="bg-[#101311] text-[#F3F4EF]">
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#9AA49C] mb-1.5">
                  Brand / Manufacturer
                </label>
                <input
                  type="text"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  placeholder="e.g., Apple, Dell, Samsung, Nike"
                  className={inputBase}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#9AA49C] mb-1.5">
                  Primary Color
                </label>
                <select
                  value={primaryColor}
                  onChange={(e) => setPrimaryColor(e.target.value)}
                  className={inputBase}
                >
                  {COMMON_COLORS.map((c) => (
                    <option key={c.name} value={c.name} className="bg-[#101311] text-[#F3F4EF]">
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {/* 02. Photos */}
          <section>
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#252E27]">
              <div className="flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-[#45B58A]" />
                <h3 className="font-display text-base font-semibold text-[#F3F4EF]">
                  02. Photos
                </h3>
              </div>
              <span className="text-xs text-[#6D7870] tabular-nums">Up to 4 images · 5MB max each</span>
            </div>

            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`relative border border-dashed rounded-xl p-6 sm:p-8 text-center cursor-pointer transition-colors ${
                isDragging
                  ? "border-[#45B58A] bg-[#1C231E]"
                  : "border-[#252E27] hover:border-[#38473C] bg-[#101311]"
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileInputChange}
                className="hidden"
              />

              <div className="flex flex-col items-center justify-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-[#161B18] border border-[#252E27] text-[#45B58A] flex items-center justify-center">
                  <Upload className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-medium text-[#F3F4EF]">
                    <span className="text-[#45B58A]">Click to upload photos</span> or drag and drop
                  </p>
                  <p className="text-xs text-[#6D7870] mt-1">
                    JPG, PNG, or WebP up to 5MB each
                  </p>
                </div>
              </div>
            </div>

            {uploadError && (
              <div className="mt-3 p-3 rounded-lg bg-rose-950/35 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                {uploadError}
              </div>
            )}

            {images.length > 0 && (
              <div className="mt-4">
                <span className="text-xs font-medium text-[#9AA49C] block mb-2 tabular-nums">
                  Uploaded photos ({images.length}/4)
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {images.map((img) => (
                    <div
                      key={img.id}
                      className="group relative rounded-xl border border-[#252E27] overflow-hidden bg-[#101311]"
                    >
                      <img
                        src={img.previewUrl}
                        alt={img.name}
                        className="w-full h-24 object-cover"
                      />
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeImage(img.id);
                        }}
                        className="absolute top-1.5 right-1.5 p-1 rounded-md bg-[#101311]/85 text-[#F3F4EF] hover:bg-rose-600 transition-colors cursor-pointer"
                        title="Remove photo"
                        aria-label={`Remove ${img.name}`}
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                      <div className="px-2 py-1.5 bg-[#161B18] border-t border-[#252E27] text-[11px] text-[#9AA49C] truncate tabular-nums">
                        {img.name} · {(img.size / 1024).toFixed(0)} KB
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-3 p-3 rounded-xl bg-[#101311] border border-[#252E27] text-xs text-[#9AA49C] flex items-start gap-2.5">
              <Info className="w-4 h-4 text-[#45B58A] shrink-0 mt-0.5" />
              <p>
                No photo available? The matching system automatically shifts weight to your description and item attributes.
              </p>
            </div>
          </section>

          {/* 03. Location & Time */}
          <section>
            <div className="flex items-center gap-2 pb-3 mb-4 border-b border-[#252E27]">
              <MapPin className="w-4 h-4 text-[#45B58A]" />
              <h3 className="font-display text-base font-semibold text-[#F3F4EF]">
                03. Location &amp; Time
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#9AA49C] mb-1.5">
                  Sylhet Area / Hub <span className="text-[#45B58A]">*</span>
                </label>
                <select
                  value={campusLocation}
                  onChange={(e) => setCampusLocation(e.target.value)}
                  className={inputBase}
                >
                  {CAMPUS_LOCATIONS.map((loc) => (
                    <option key={loc.id} value={loc.id} className="bg-[#101311] text-[#F3F4EF]">
                      {loc.name} ({loc.zone})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="specificLocation" className="block text-xs font-medium text-[#9AA49C] mb-1.5">
                  Exact Spot / Landmark <span className="text-[#45B58A]">*</span>
                </label>
                <input
                  id="specificLocation"
                  type="text"
                  value={specificLocation}
                  onChange={(e) => setSpecificLocation(e.target.value)}
                  placeholder="e.g., 2nd Floor Study Hall, Desk 24"
                  className={`${inputBase} ${formErrors.specificLocation ? "border-rose-500/80 bg-rose-950/15" : ""}`}
                />
                {formErrors.specificLocation && (
                  <p className="mt-1.5 text-xs text-rose-400 flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    {formErrors.specificLocation}
                  </p>
                )}
              </div>

              <div className="sm:col-span-2">
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium text-[#9AA49C]">
                    {isLost ? "Date & Time Last Seen" : "Date & Time Found"} <span className="text-[#45B58A]">*</span>
                  </label>
                  <div className="flex items-center gap-1.5">
                    {(["now", "today", "yesterday"] as const).map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setQuickTime(preset)}
                        className="px-2.5 py-0.5 rounded-md text-xs font-medium bg-[#101311] border border-[#252E27] text-[#9AA49C] hover:text-[#F3F4EF] hover:border-[#38473C] transition-colors capitalize cursor-pointer"
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>
                <input
                  type="datetime-local"
                  value={dateTime}
                  onChange={(e) => setDateTime(e.target.value)}
                  className={inputBase}
                />
              </div>
            </div>
          </section>

          {/* 04. Identification & Secret Verification */}
          <section>
            <div className="flex items-center gap-2 pb-3 mb-4 border-b border-[#252E27]">
              <FileText className="w-4 h-4 text-[#45B58A]" />
              <h3 className="font-display text-base font-semibold text-[#F3F4EF]">
                04. Identification &amp; Secret Verification
              </h3>
            </div>

            <div className="space-y-4">
              <div>
                <label htmlFor="description" className="block text-xs font-medium text-[#9AA49C] mb-1.5">
                  Detailed Description <span className="text-[#45B58A]">*</span>
                </label>
                <textarea
                  id="description"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe material, size, condition, accessories, or context..."
                  className={`${inputBase} ${formErrors.description ? "border-rose-500/80 bg-rose-950/15" : ""}`}
                />
                {formErrors.description && (
                  <p className="mt-1.5 text-xs text-rose-400 flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    {formErrors.description}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-[#9AA49C] mb-1.5">
                  Distinguishing Features &amp; Marks
                </label>
                <input
                  type="text"
                  value={uniqueMarks}
                  onChange={(e) => setUniqueMarks(e.target.value)}
                  placeholder="e.g., Scratch on bottom-left, sticker on lid, worn zipper"
                  className={inputBase}
                />
              </div>

              <div className="pt-4 border-t border-[#252E27]">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-2">
                    <Shield className="w-4 h-4 text-[#45B58A]" />
                    <label className="text-xs font-medium text-[#F3F4EF]">
                      Secret Verification Detail
                    </label>
                  </div>
                  <button
                    type="button"
                    onClick={handleGenerateChallenges}
                    disabled={isGeneratingChallenge}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#1C231E] hover:bg-[#232C25] text-[#45B58A] border border-[#252E27] hover:border-[#45B58A]/40 transition-colors disabled:opacity-50 cursor-pointer self-start sm:self-auto whitespace-nowrap"
                  >
                    {isGeneratingChallenge ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Generating...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Suggest Security Questions</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="text-xs text-[#6D7870] mb-2.5">
                  {isLost
                    ? "Note a private detail only you would know (lock screen photo, interior pocket item, engraving)."
                    : "Note a hidden detail a legitimate owner should confirm before pickup."}
                </p>
                <input
                  type="text"
                  value={secretVerificationHint}
                  onChange={(e) => setSecretVerificationHint(e.target.value)}
                  placeholder="e.g., Wallpaper shows a golden retriever; 3 coins in inside pocket"
                  className={inputBase}
                />

                {challengeSuggestions.length > 0 && (
                  <div className="mt-3 p-3 rounded-xl bg-[#101311] border border-[#252E27] space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#45B58A]">
                        Suggested Verification Prompts
                      </span>
                      <span className="text-[#6D7870]">Click to apply</span>
                    </div>
                    <div className="space-y-1.5">
                      {challengeSuggestions.map((suggestion, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setSecretVerificationHint(suggestion)}
                          className="w-full text-left px-3 py-2 rounded-lg bg-[#161B18] hover:bg-[#1C231E] border border-[#252E27] hover:border-[#38473C] text-xs text-[#9AA49C] hover:text-[#F3F4EF] transition-colors cursor-pointer flex items-start gap-2.5"
                        >
                          <span className="font-mono text-[11px] text-[#45B58A] tabular-nums shrink-0 mt-0.5">
                            0{idx + 1}.
                          </span>
                          <span className="flex-1 leading-snug">{suggestion}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* 05. Contact Information */}
          <section>
            <div className="flex items-center gap-2 pb-3 mb-4 border-b border-[#252E27]">
              <User className="w-4 h-4 text-[#45B58A]" />
              <h3 className="font-display text-base font-semibold text-[#F3F4EF]">
                05. Contact Information
              </h3>
            </div>

            {user ? (
              <div className="mb-4 px-4 py-3 rounded-xl bg-[#101311] border border-[#252E27] flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-[#9AA49C]">
                  Signed in as <strong className="text-[#F3F4EF]">{user.name}</strong> ({user.email})
                </span>
                <span className="font-mono text-[11px] font-medium text-[#45B58A]">
                  {user.role === "admin" ? "Admin" : "Citizen"}
                </span>
              </div>
            ) : (
              <div className="mb-4 p-3.5 rounded-xl bg-[#101311] border border-[#252E27] text-[#9AA49C] text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start sm:items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-[#45B58A] shrink-0 mt-0.5 sm:mt-0" />
                  <span>Sign in or create an account to register your report.</span>
                </div>
                {onRequireAuth && (
                  <button
                    type="button"
                    onClick={onRequireAuth}
                    className="self-start sm:self-auto px-3.5 py-1.5 rounded-lg bg-[#45B58A] hover:bg-[#3CA37C] text-[#0D120F] font-semibold text-xs transition-colors shrink-0 cursor-pointer whitespace-nowrap"
                  >
                    Sign In
                  </button>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="reporterName" className="block text-xs font-medium text-[#9AA49C] mb-1.5">
                  Full Name <span className="text-[#45B58A]">*</span>
                </label>
                <input
                  id="reporterName"
                  type="text"
                  value={reporterName}
                  onChange={(e) => setReporterName(e.target.value)}
                  placeholder="e.g., Tanvir Ahmed"
                  className={`${inputBase} ${formErrors.reporterName ? "border-rose-500/80 bg-rose-950/15" : ""}`}
                />
                {formErrors.reporterName && (
                  <p className="mt-1.5 text-xs text-rose-400 flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    {formErrors.reporterName}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="contactEmail" className="block text-xs font-medium text-[#9AA49C] mb-1.5">
                  Contact Email <span className="text-[#45B58A]">*</span>
                </label>
                <input
                  id="contactEmail"
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={`${inputBase} ${formErrors.contactEmail ? "border-rose-500/80 bg-rose-950/15" : ""}`}
                />
                {formErrors.contactEmail && (
                  <p className="mt-1.5 text-xs text-rose-400 flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    {formErrors.contactEmail}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-[#9AA49C] mb-1.5">
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="+880 1711-000000"
                  className={inputBase}
                />
              </div>

              <div className="sm:col-span-2 pt-1">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consentPrivacy}
                    onChange={(e) => setConsentPrivacy(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-[#252E27] bg-[#101311] text-[#45B58A] focus:ring-[#45B58A]"
                  />
                  <span className="text-xs text-[#9AA49C] leading-relaxed">
                    I agree to cross-match this report against Sylhet lost &amp; found records. Personal phone and email details stay private until ownership is verified.
                  </span>
                </label>
              </div>
            </div>
          </section>

          {serverError && (
            <div className="p-4 rounded-xl bg-rose-950/35 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold">Unable to submit report:</span>
                <p className="mt-0.5">{serverError}</p>
              </div>
            </div>
          )}

          {/* Submission Footer */}
          <div className="pt-5 border-t border-[#252E27] flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-xs text-[#6D7870]">
              <Shield className="w-4 h-4 text-[#45B58A] shrink-0" />
              <span>Private details remain protected until verification</span>
            </div>

            <div className="flex items-center gap-2.5 w-full sm:w-auto">
              <button
                type="button"
                onClick={resetForm}
                className="flex-1 sm:flex-none px-4 py-2.5 rounded-lg text-sm font-medium text-[#9AA49C] bg-[#101311] border border-[#252E27] hover:text-[#F3F4EF] hover:border-[#38473C] transition-colors cursor-pointer"
              >
                Clear
              </button>
              <button
                type="submit"
                disabled={isSubmitting || !consentPrivacy}
                className="flex-1 sm:flex-none px-5 py-2.5 rounded-lg text-sm font-semibold text-[#0D120F] bg-[#45B58A] hover:bg-[#3CA37C] transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
              >
                {isSubmitting ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>{submissionStep || "Submitting..."}</span>
                  </>
                ) : (
                  <>
                    <span>Submit {isLost ? "Lost" : "Found"} Report</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
