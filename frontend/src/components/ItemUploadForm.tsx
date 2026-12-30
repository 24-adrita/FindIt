"use client";

import React, { useState, useRef, DragEvent, ChangeEvent } from "react";
import {
  Upload,
  Image as ImageIcon,
  X,
  AlertCircle,
  CheckCircle2,
  MapPin,
  Sparkles,
  Tag,
  Shield,
  FileText,
  ArrowRight,
} from "lucide-react";
import {
  ReportType,
  ItemCategory,
  UploadedImage,
  CAMPUS_LOCATIONS,
  ITEM_CATEGORIES,
  COMMON_COLORS,
  StoredItemReport,
  formatSylhetLocation,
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
  // Form State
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
  const [secondaryColor, setSecondaryColor] = useState("None");
  const [campusLocation, setCampusLocation] = useState(CAMPUS_LOCATIONS[0].id);
  const [specificLocation, setSpecificLocation] = useState("");
  const [dateTime, setDateTime] = useState("");
  const [description, setDescription] = useState("");
  const [secretVerificationHint, setSecretVerificationHint] = useState("");

  // Verification Question suggestion state
  const [isGeneratingChallenge, setIsGeneratingChallenge] = useState(false);
  const [challengeSuggestions, setChallengeSuggestions] = useState<string[]>([]);

  // Uploaded images state
  const [images, setImages] = useState<UploadedImage[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Submission state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionStep, setSubmissionStep] = useState<string>("");
  const [submittedReport, setSubmittedReport] = useState<StoredItemReport | null>(null);
  const [formErrors, setFormErrors] = useState<{ [key: string]: string }>({});
  const [serverError, setServerError] = useState<string | null>(null);

  // Suggest verification questions
  const handleGenerateChallenges = async () => {
    if (!title.trim() && !description.trim()) {
      setUploadError("Please enter an item title or description first.");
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
      });
      if (res.challenges && res.challenges.length > 0) {
        setChallengeSuggestions(res.challenges);
      }
    } catch {
      setUploadError("Could not suggest questions right now. You can type your own below.");
    } finally {
      setIsGeneratingChallenge(false);
    }
  };

  // Image Upload Handlers
  const handleFiles = (files: FileList | null) => {
    if (!files) return;
    setUploadError(null);

    const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/jpg"];
    const maxSizeBytes = 5 * 1024 * 1024; // 5MB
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

  // Helper date buttons (local timezone)
  const setQuickTime = (type: "now" | "today" | "yesterday") => {
    const d = new Date();
    if (type === "yesterday") {
      d.setDate(d.getDate() - 1);
    }
    const localIso = new Date(d.getTime() - d.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 16);
    setDateTime(localIso);
  };

  // Validation
  const validateForm = () => {
    const errors: { [key: string]: string } = {};

    if (!title.trim()) {
      errors.title = "Please enter an item title.";
    } else if (title.trim().length < 3) {
      errors.title = "Item title must be at least 3 characters.";
    }

    if (!specificLocation.trim()) {
      errors.specificLocation = "Please enter the spot or landmark.";
    }

    if (!description.trim()) {
      errors.description = "Please add a short description.";
    } else if (description.trim().length < 10) {
      errors.description = "Please write at least 10 characters to help match your item.";
    }

    setFormErrors(errors);
    const firstKey = Object.keys(errors)[0];
    if (firstKey) {
      const el = document.getElementById(firstKey);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      return false;
    }
    return true;
  };

  // Form Submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!token) {
      setServerError("Please sign in first before submitting a report.");
      if (onRequireAuth) {
        onRequireAuth();
      }
      return;
    }

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    setServerError(null);

    try {
      setSubmissionStep("Preparing report...");
      const formData = new FormData();
      formData.append("type", reportType);
      formData.append("title", title.trim());
      formData.append("category", category);
      formData.append("brand", brand.trim());
      formData.append("primaryColor", primaryColor);
      formData.append("secondaryColor", "None");
      formData.append("campusLocation", campusLocation);
      formData.append("specificLocation", specificLocation.trim());
      formData.append("dateTime", dateTime || new Date().toISOString().slice(0, 16));
      formData.append("description", description.trim());
      formData.append("uniqueMarks", "");
      formData.append("secretVerificationDetail", secretVerificationHint.trim());
      formData.append("submitterName", (user?.name || "Sylhet Member").trim());
      formData.append("submitterStudentId", (user?.studentId || "").trim());
      formData.append("submitterEmail", (user?.email || "").trim());
      formData.append("submitterPhone", (user?.phone || "").trim());

      // Append uploaded image files
      images.forEach((img) => {
        if (img.file) {
          formData.append("images", img.file);
        }
      });

      setSubmissionStep(
        images.length > 0
          ? `Uploading ${images.length} photo(s) & saving...`
          : "Saving your report..."
      );

      // Submit to Express REST backend (POST /api/items) with JWT token
      const savedReport = await submitItemReport(formData, token);

      setIsSubmitting(false);
      setSubmittedReport(savedReport);

      // Reset form inputs only after successful submission
      setTitle("");
      setBrand("");
      setSpecificLocation("");
      setDescription("");
      setSecretVerificationHint("");
      setChallengeSuggestions([]);
      setImages([]);
      setFormErrors({});
      setServerError(null);

      // Notify parent feed component
      if (onReportCreated) {
        onReportCreated(savedReport);
      }
    } catch (err: unknown) {
      console.error("Submission failed:", err);
      setIsSubmitting(false);
      const message =
        err instanceof Error
          ? err.message
          : "Could not submit your report right now. Please try again.";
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
    setSecretVerificationHint("");
    setChallengeSuggestions([]);
    setImages([]);
    setFormErrors({});
  };

  // Theme accents
  const isLost = reportType === "lost";
  const theme = {
    badge: isLost
      ? "bg-[#F9EBD2] text-[#3B2804] border-[#B89B63]/40"
      : "bg-[#E2F0E4] text-[#0B2B1D] border-[#245B45]/25",
    ringFocus: "focus:ring-2 focus:ring-[#245B45]/20 focus:border-[#245B45]",
    buttonPrimary: isLost
      ? "bg-[#B89B63] hover:bg-[#9E824C] text-[#F5F2EB] font-semibold shadow-sm"
      : "bg-[#245B45] hover:bg-[#1C4736] text-[#F5F2EB] font-semibold shadow-sm",
  };

  return (
    <div id="report-form" className="w-full max-w-4xl mx-auto text-[#1E2420]">
      {/* Success Modal / Receipt */}
      {submittedReport && (
        <div className="mb-8 p-6 sm:p-8 rounded-2xl bg-[#FAF8F4] border border-[#245B45]/30 shadow-[0_12px_32px_-8px_rgba(32,39,34,0.1)] modal-panel-in">
          <div className="flex items-start gap-4">
            <div className="p-3 bg-[#E2F0E4] text-[#245B45] border border-[#245B45]/15 rounded-xl animate-success-pop">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div className="flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase tracking-wider bg-[#E2F0E4] text-[#0B2B1D] border border-[#245B45]/20">
                    Report Registered Successfully
                  </span>
                  <h3 className="font-headline text-2xl font-bold text-[#1E2420] mt-1.5">
                    {submittedReport.reportType === "lost" ? "Lost Item Report" : "Found Item Report"} #{submittedReport.id}
                  </h3>
                </div>
                <div className="text-right">
                  <span className="text-xs text-[#3F4742] block">System Tracking Code</span>
                  <span className="text-sm font-mono font-bold text-[#245B45] bg-[#F3F0EA] px-2.5 py-1 rounded-md border border-[#DDD7CB]">
                    {submittedReport.id}
                  </span>
                </div>
              </div>

              <div className="mt-4 p-4 rounded-xl bg-[#F3F0EA] border border-[#DDD7CB] grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
                <div>
                  <span className="text-xs text-[#3F4742] block font-medium">Item Title</span>
                  <p className="font-semibold text-[#1E2420]">{submittedReport.title}</p>
                </div>
                <div>
                  <span className="text-xs text-[#3F4742] block font-medium">Category</span>
                  <p className="font-semibold text-[#1E2420] capitalize">
                    {submittedReport.category.replace("_", " ")}
                  </p>
                </div>
                <div>
                  <span className="text-xs text-[#3F4742] block font-medium">Area in Sylhet</span>
                  <p className="font-semibold text-[#1E2420]">
                    {formatSylhetLocation(submittedReport.campusLocation)}
                  </p>
                </div>
              </div>

              {/* Matching ready note */}
              <div className="mt-4 p-3.5 rounded-xl bg-[#E2F0E4]/60 border border-[#245B45]/15 text-xs text-[#3F4742] flex items-start gap-2.5">
                <Sparkles className="w-4 h-4 text-[#245B45] shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-[#0B2B1D]">Ready for matching</span>
                  <p className="mt-0.5 text-[#3F4742]">
                    {submittedReport.images.length > 0
                      ? `Your report and ${submittedReport.images.length} photo(s) are saved and ready for automatic matching.`
                      : "Your report is saved. Even without a photo, your description and item details will be used for matching."}
                  </p>
                </div>
              </div>

              {/* Action buttons */}
              <div className="mt-6 flex flex-wrap items-center gap-3">
                {submittedReport.reportType === "lost" && onFindMatches && (
                  <button
                    type="button"
                    onClick={() => onFindMatches(submittedReport)}
                    className="px-5 py-2.5 rounded-full text-sm text-[#F5F2EB] bg-[#245B45] hover:bg-[#1C4736] font-semibold shadow-sm transition inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4 text-[#F5F2EB]" />
                    <span>Find Matching Items</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-5 py-2.5 rounded-full font-semibold text-sm text-[#1E2420] bg-[#FAF8F4] border border-[#DDD7CB] hover:bg-[#ECE8DE] transition cursor-pointer"
                >
                  Submit Another Report
                </button>
                {onBackToFeed ? (
                  <button
                    type="button"
                    onClick={onBackToFeed}
                    className="px-5 py-2.5 rounded-full text-sm text-[#F5F2EB] bg-[#245B45] hover:bg-[#1C4736] font-semibold shadow-sm transition inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    View Sylhet Feed
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <a
                    href="#recent-items"
                    className="px-5 py-2.5 rounded-full text-sm text-[#F5F2EB] bg-[#245B45] hover:bg-[#1C4736] font-semibold shadow-sm transition inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    View Sylhet Feed
                    <ArrowRight className="w-4 h-4" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Upload Form Container */}
      {!submittedReport && (
      <div className="bg-[#FAF8F4] rounded-2xl shadow-[0_8px_30px_rgb(32,39,34,0.06)] border border-[#DDD7CB] overflow-hidden text-[#1E2420] auth-form-up">
        {/* Banner with Back Navigation & Lost vs Found Toggle */}
        <div className="p-6 sm:p-8 bg-[#F3F0EA] border-b border-[#DDD7CB] text-[#1E2420]">
          {onBackToFeed && (
            <div className="mb-4">
              <button
                type="button"
                onClick={onBackToFeed}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#3F4742] hover:text-[#245B45] transition cursor-pointer"
              >
                <span>&larr; Back to Items Feed</span>
              </button>
            </div>
          )}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-headline text-2xl sm:text-3xl font-bold tracking-tight text-[#1E2420]">
                {isLost ? "Report a Lost Item" : "Report a Found Item"}
              </h2>
              <p className="text-xs sm:text-sm text-[#3F4742] mt-1">
                {isLost
                  ? "Share the essential details so we can match it with found reports."
                  : "Post what you found so the owner can verify and claim it."}
              </p>
            </div>

            {/* Type Switcher Buttons */}
            <div className="bg-[#DDD7CB]/70 p-1 rounded-full flex items-center border border-[#DDD7CB] self-start sm:self-center">
              <button
                type="button"
                onClick={() => {
                  setReportType("lost");
                  onTypeChange?.("lost");
                }}
                className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                  isLost
                    ? "bg-[#B89B63] text-[#F5F2EB] shadow-sm"
                    : "text-[#3F4742] hover:text-[#1E2420]"
                }`}
              >
                I Lost Something
              </button>
              <button
                type="button"
                onClick={() => {
                  setReportType("found");
                  onTypeChange?.("found");
                }}
                className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                  !isLost
                    ? "bg-[#245B45] text-[#F5F2EB] shadow-sm"
                    : "text-[#3F4742] hover:text-[#1E2420]"
                }`}
              >
                I Found Something
              </button>
            </div>
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-7 bg-[#FAF8F4]">
          {!user && (
            <div className="p-3.5 rounded-xl bg-[#F3F0EA] border border-[#DDD7CB] text-[#3F4742] text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-[#245B45] shrink-0" />
                <span>Sign in first to submit a report.</span>
              </div>
              {onRequireAuth && (
                <button
                  type="button"
                  onClick={onRequireAuth}
                  className="self-start sm:self-auto px-4 py-1.5 rounded-full bg-[#245B45] hover:bg-[#1C4736] text-[#F5F2EB] font-semibold text-xs transition shrink-0 cursor-pointer"
                >
                  Sign In
                </button>
              )}
            </div>
          )}

          {/* Section 1: Item Basic Info */}
          <div>
            <div className="flex items-center gap-2 pb-2.5 mb-4 border-b border-[#DDD7CB]">
              <Tag className="w-4 h-4 text-[#245B45]" />
              <h3 className="font-headline text-base font-bold text-[#1E2420]">
                Item Details
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Item Title */}
              <div className="sm:col-span-2">
                <label htmlFor="title" className="block text-xs font-semibold text-[#3F4742] uppercase tracking-wider mb-1.5">
                  Item Name / Title <span className="text-[#245B45]">*</span>
                </label>
                <input
                  id="title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={
                    isLost
                      ? "e.g., Black Samsung phone, brown leather wallet"
                      : "e.g., Keyring with 3 keys and red tag"
                  }
                  className={`w-full px-4 py-2.5 rounded-xl border ${
                    formErrors.title ? "border-[#BA1A1A] bg-[#FCE2DF]/25" : "border-[#DDD7CB] bg-[#FAF8F4]"
                  } text-sm text-[#1E2420] placeholder:text-[#545D57]/70 focus:outline-none ${theme.ringFocus}`}
                />
                {formErrors.title && (
                  <p className="mt-1 text-xs text-[#BA1A1A] flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" />
                    {formErrors.title}
                  </p>
                )}
              </div>

              {/* Category */}
              <div>
                <label className="block text-xs font-semibold text-[#3F4742] uppercase tracking-wider mb-1.5">
                  Category <span className="text-[#245B45]">*</span>
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ItemCategory)}
                  className={`w-full px-4 py-2.5 rounded-xl border border-[#DDD7CB] bg-[#FAF8F4] text-sm text-[#1E2420] focus:outline-none ${theme.ringFocus}`}
                >
                  {ITEM_CATEGORIES.map((cat) => (
                    <option key={cat.id} value={cat.id} className="bg-[#FAF8F4] text-[#1E2420]">
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Color */}
              <div>
                <label className="block text-xs font-semibold text-[#3F4742] uppercase tracking-wider mb-1.5">
                  Color <span className="text-[#245B45]">*</span>
                </label>
                <select
                  value={primaryColor}
                  onChange={(e) => setPrimaryColor(e.target.value)}
                  className={`w-full px-4 py-2.5 rounded-xl border border-[#DDD7CB] bg-[#FAF8F4] text-sm text-[#1E2420] focus:outline-none ${theme.ringFocus}`}
                >
                  {COMMON_COLORS.map((c) => (
                    <option key={c.name} value={c.name} className="bg-[#FAF8F4] text-[#1E2420]">
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Brand / Model (Optional) */}
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#3F4742] uppercase tracking-wider mb-1.5">
                  Brand <span className="text-[#545D57] normal-case">(optional)</span>
                </label>
                <input
                  type="text"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  placeholder="e.g., Samsung, Apple, Walton, Bata, Apex"
                  className={`w-full px-4 py-2.5 rounded-xl border border-[#DDD7CB] bg-[#FAF8F4] text-sm text-[#1E2420] placeholder:text-[#545D57]/70 focus:outline-none ${theme.ringFocus}`}
                />
              </div>
            </div>
          </div>

          {/* Section 2: Photos (Optional) */}
          <div>
            <div className="flex items-center justify-between pb-2.5 mb-4 border-b border-[#DDD7CB]">
              <div className="flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-[#245B45]" />
                <h3 className="font-headline text-base font-bold text-[#1E2420]">
                  Photos <span className="font-sans text-xs font-normal text-[#545D57]">(optional)</span>
                </h3>
              </div>
              <span className="text-xs text-[#545D57]">Up to 4 photos (JPG, PNG)</span>
            </div>

            {/* Drag & Drop Zone */}
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`relative border-2 border-dashed rounded-xl p-5 sm:p-6 text-center cursor-pointer transition-all duration-200 ${
                isDragging
                  ? "border-[#245B45] bg-[#E2F0E4]/40 scale-[1.01]"
                  : "border-[#C7C0B1] hover:border-[#245B45] bg-[#F3F0EA] hover:bg-[#ECE8DE]"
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

              <div className="flex flex-col items-center justify-center gap-2">
                <div className="p-2.5 bg-[#FAF8F4] rounded-xl border border-[#DDD7CB] text-[#245B45] shadow-xs">
                  <Upload className="w-5 h-5" />
                </div>
                <p className="text-xs sm:text-sm font-medium text-[#1E2420]">
                  <span className="text-[#245B45] font-semibold underline">Click to upload photos</span> or drag and drop
                </p>
              </div>
            </div>

            {/* Upload Error Banner */}
            {uploadError && (
              <div className="mt-3 p-3 rounded-xl bg-[#FCE2DF] border border-[#BA1A1A]/25 text-[#520808] text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-[#BA1A1A]" />
                {uploadError}
              </div>
            )}

            {/* Image Previews */}
            {images.length > 0 && (
              <div className="mt-4">
                <span className="text-xs font-semibold text-[#3F4742] block mb-2">
                  Uploaded Images ({images.length}/4):
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {images.map((img) => (
                    <div
                      key={img.id}
                      className="group relative rounded-xl border border-[#DDD7CB] overflow-hidden bg-[#F3F0EA] shadow-xs"
                    >
                      <img
                        src={img.previewUrl}
                        alt={img.name}
                        className="w-full h-28 object-cover group-hover:scale-105 transition duration-200"
                      />
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeImage(img.id);
                        }}
                        className="absolute top-1.5 right-1.5 p-1 rounded-full bg-[#1E2420]/75 text-[#F5F2EB] hover:bg-[#BA1A1A] transition cursor-pointer"
                        title="Remove photo"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                      <div className="p-1.5 bg-[#FAF8F4] border-t border-[#DDD7CB] text-[10px] text-[#3F4742] truncate">
                        {img.name} ({(img.size / 1024).toFixed(0)} KB)
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Section 3: Location & Date */}
          <div>
            <div className="flex items-center gap-2 pb-2.5 mb-4 border-b border-[#DDD7CB]">
              <MapPin className="w-4 h-4 text-[#245B45]" />
              <h3 className="font-headline text-base font-bold text-[#1E2420]">
                Where &amp; When
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Sylhet Area */}
              <div>
                <label className="block text-xs font-semibold text-[#3F4742] uppercase tracking-wider mb-1.5">
                  Area in Sylhet <span className="text-[#245B45]">*</span>
                </label>
                <select
                  value={campusLocation}
                  onChange={(e) => setCampusLocation(e.target.value)}
                  className={`w-full px-4 py-2.5 rounded-xl border border-[#DDD7CB] bg-[#FAF8F4] text-sm text-[#1E2420] focus:outline-none ${theme.ringFocus}`}
                >
                  {CAMPUS_LOCATIONS.map((loc) => (
                    <option key={loc.id} value={loc.id} className="bg-[#FAF8F4] text-[#1E2420]">
                      {loc.name.split(" (")[0]}
                    </option>
                  ))}
                </select>
              </div>

              {/* Exact Spot */}
              <div>
                <label htmlFor="specificLocation" className="block text-xs font-semibold text-[#3F4742] uppercase tracking-wider mb-1.5">
                  Exact Spot / Landmark <span className="text-[#245B45]">*</span>
                </label>
                <input
                  id="specificLocation"
                  type="text"
                  value={specificLocation}
                  onChange={(e) => setSpecificLocation(e.target.value)}
                  placeholder="e.g., Outside Al-Hamra or Amberkhana point"
                  className={`w-full px-4 py-2.5 rounded-xl border ${
                    formErrors.specificLocation ? "border-[#BA1A1A] bg-[#FCE2DF]/25" : "border-[#DDD7CB] bg-[#FAF8F4]"
                  } text-sm text-[#1E2420] placeholder:text-[#545D57]/70 focus:outline-none ${theme.ringFocus}`}
                />
                {formErrors.specificLocation && (
                  <p className="mt-1 text-xs text-[#BA1A1A] flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" />
                    {formErrors.specificLocation}
                  </p>
                )}
              </div>

              {/* Date & Time */}
              <div className="sm:col-span-2">
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-[#3F4742] uppercase tracking-wider">
                    {isLost ? "When Was It Lost?" : "When Was It Found?"} <span className="text-[#245B45]">*</span>
                  </label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setQuickTime("now")}
                      className="interactive-pill px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#F3F0EA] border border-[#DDD7CB] text-[#3F4742] hover:text-[#1E2420] hover:bg-[#ECE8DE] cursor-pointer"
                    >
                      Now
                    </button>
                    <button
                      type="button"
                      onClick={() => setQuickTime("today")}
                      className="interactive-pill px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#F3F0EA] border border-[#DDD7CB] text-[#3F4742] hover:text-[#1E2420] hover:bg-[#ECE8DE] cursor-pointer"
                    >
                      Today
                    </button>
                    <button
                      type="button"
                      onClick={() => setQuickTime("yesterday")}
                      className="interactive-pill px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#F3F0EA] border border-[#DDD7CB] text-[#3F4742] hover:text-[#1E2420] hover:bg-[#ECE8DE] cursor-pointer"
                    >
                      Yesterday
                    </button>
                  </div>
                </div>
                <input
                  type="datetime-local"
                  value={dateTime}
                  onChange={(e) => setDateTime(e.target.value)}
                  className={`w-full px-4 py-2.5 rounded-xl border border-[#DDD7CB] bg-[#FAF8F4] text-sm text-[#1E2420] focus:outline-none ${theme.ringFocus}`}
                />
              </div>
            </div>
          </div>

          {/* Section 4: Description & Optional Private Detail */}
          <div>
            <div className="flex items-center gap-2 pb-2.5 mb-4 border-b border-[#DDD7CB]">
              <FileText className="w-4 h-4 text-[#245B45]" />
              <h3 className="font-headline text-base font-bold text-[#1E2420]">
                Description &amp; Verification
              </h3>
            </div>

            <div className="space-y-4">
              {/* Description */}
              <div>
                <label htmlFor="description" className="block text-xs font-semibold text-[#3F4742] uppercase tracking-wider mb-1.5">
                  Description <span className="text-[#245B45]">*</span>
                </label>
                <textarea
                  id="description"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe size, condition, marks, or anything helpful to identify it."
                  className={`w-full px-4 py-2.5 rounded-xl border ${
                    formErrors.description ? "border-[#BA1A1A] bg-[#FCE2DF]/25" : "border-[#DDD7CB] bg-[#FAF8F4]"
                  } text-sm text-[#1E2420] placeholder:text-[#545D57]/70 focus:outline-none ${theme.ringFocus}`}
                />
                {formErrors.description && (
                  <p className="mt-1 text-xs text-[#BA1A1A] flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" />
                    {formErrors.description}
                  </p>
                )}
              </div>

              {/* Private Verification Detail (Optional) */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <label className="text-xs font-semibold text-[#3F4742] uppercase tracking-wider">
                    Private Verification Detail <span className="text-[#545D57] normal-case">(optional)</span>
                  </label>
                  <button
                    type="button"
                    onClick={handleGenerateChallenges}
                    disabled={isGeneratingChallenge}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-semibold bg-[#E2F0E4] hover:bg-[#D5EDD5] text-[#0B2B1D] border border-[#245B45]/20 transition disabled:opacity-50 cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3 text-[#245B45]" />
                    <span>{isGeneratingChallenge ? "Suggesting..." : "Suggest ideas"}</span>
                  </button>
                </div>
                <input
                  type="text"
                  value={secretVerificationHint}
                  onChange={(e) => setSecretVerificationHint(e.target.value)}
                  placeholder="e.g., Lockscreen wallpaper, sticker inside, or card/keychain detail (hidden from public)"
                  className={`w-full px-4 py-2.5 rounded-xl border border-[#DDD7CB] bg-[#FAF8F4] text-sm text-[#1E2420] placeholder:text-[#545D57]/70 focus:outline-none ${theme.ringFocus}`}
                />

                {challengeSuggestions.length > 0 && (
                  <div className="mt-2.5 p-3 rounded-xl bg-[#F3F0EA] border border-[#DDD7CB] space-y-1.5 animate-slide-up">
                    <span className="text-[11px] font-semibold text-[#245B45] block">
                      Click one to use:
                    </span>
                    {challengeSuggestions.map((suggestion, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setSecretVerificationHint(suggestion)}
                        className="interactive-pill w-full text-left px-3 py-1.5 rounded-lg bg-[#FAF8F4] hover:bg-[#E2F0E4]/50 border border-[#DDD7CB] text-xs text-[#3F4742] hover:text-[#0B2B1D] cursor-pointer"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Server Error Alert */}
          {serverError && (
            <div className="p-4 rounded-xl bg-[#FCE2DF] border border-[#BA1A1A]/25 text-[#520808] text-xs flex items-start gap-2.5">
              <AlertCircle className="w-5 h-5 text-[#BA1A1A] shrink-0 mt-0.5" />
              <div>
                <span className="font-bold">Could not submit report</span>
                <p className="mt-0.5">{serverError}</p>
              </div>
            </div>
          )}

          {/* Submission Bar */}
          <div className="pt-4 border-t border-[#DDD7CB] flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-xs text-[#3F4742]">
              <Shield className="w-4 h-4 text-[#245B45] shrink-0" />
              <span>
                {user
                  ? `Posting as ${user.name} (${user.email}) · stays private`
                  : "Your contact details stay private until ownership is verified"}
              </span>
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto">
              <button
                type="button"
                onClick={resetForm}
                className="w-full sm:w-auto px-4 py-2.5 rounded-full text-sm font-semibold text-[#3F4742] hover:text-[#1E2420] hover:bg-[#ECE8DE] border border-transparent hover:border-[#DDD7CB] transition cursor-pointer"
              >
                Clear
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className={`interactive-pill w-full sm:w-auto px-6 py-2.5 rounded-full text-sm flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed ${theme.buttonPrimary} cursor-pointer`}
              >
                {isSubmitting ? (
                  <>
                    <span className="w-4 h-4 border-2 border-[#F5F2EB]/30 border-t-[#F5F2EB] rounded-full animate-spin" />
                    <span>{submissionStep || "Processing..."}</span>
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
      )}
    </div>
  );
}
