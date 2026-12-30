import { StoredItemReport, ReportType, ItemCategory } from "../types/item";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

/**
 * Resolves an image URL to an absolute URL pointing to the backend static file server if relative.
 */
export function resolveImageUrl(url?: string | null): string | null {
  if (!url || typeof url !== "string") return null;
  let trimmed = url.trim();
  if (!trimmed) return null;

  // Rewrite legacy localhost/127.0.0.1 upload or dataset URLs to relative paths
  const localMatch = trimmed.match(
    /^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?(\/(?:uploads|dataset_images|images)\/.*)$/i
  );
  if (localMatch) {
    trimmed = localMatch[1];
  }

  if (trimmed.startsWith("http://") || trimmed.startsWith("https://") || trimmed.startsWith("data:")) {
    // Upgrade http://onrender.com links to https:// to avoid mixed-content blocking
    if (/^http:\/\/[^/]+\.onrender\.com\//i.test(trimmed)) {
      return trimmed.replace(/^http:\/\//i, "https://");
    }
    return trimmed;
  }
  let cleanPath = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  while (/^\/backend\/backend(\/|$)/i.test(cleanPath)) {
    cleanPath = cleanPath.replace(/^\/backend/i, "");
  }
  if (cleanPath.startsWith("/dataset_images") || cleanPath.startsWith("/images/")) {
    return cleanPath;
  }
  if (cleanPath.startsWith("/backend/") || (API_BASE && cleanPath.startsWith(`${API_BASE}/`))) {
    return cleanPath;
  }
  return `${API_BASE}${cleanPath}`;
}

/**
 * Normalizes raw MongoDB document from the backend into frontend StoredItemReport shape.
 */
export function normalizeItemReport(raw: Record<string, unknown>): StoredItemReport {
  const locationObj =
    raw.location && typeof raw.location === "object"
      ? (raw.location as Record<string, unknown>)
      : undefined;

  const rawImages = Array.isArray(raw.images) ? raw.images : [];
  const rawImageUrls = Array.isArray(raw.imageUrls)
    ? (raw.imageUrls as string[])
    : [];
  const rawImagePaths = Array.isArray(raw.imagePaths)
    ? (raw.imagePaths as string[])
    : [];

  const resolvedImageUrls = rawImageUrls.map((u) => resolveImageUrl(u) || u);

  const typeVal = ((raw.type || raw.reportType || "lost") as string).toLowerCase() as ReportType;
  const categoryVal = ((raw.category || "other") as string).toLowerCase() as ItemCategory;

  return {
    id: (raw._id || raw.id || `ITEM-${Math.random().toString(36).substring(2, 8)}`) as string,
    _id: raw._id as string | undefined,
    type: typeVal,
    reportType: typeVal,
    title: (raw.title || "Untitled Item") as string,
    category: categoryVal,
    brand: (raw.brand || "") as string,
    primaryColor: (raw.primaryColor || "Black") as string,
    secondaryColor: (raw.secondaryColor || "None") as string,
    campusLocation:
      ((locationObj?.campusZone || raw.campusLocation || "other") as string),
    specificLocation:
      ((locationObj?.specificLocation || raw.specificLocation || "Sylhet") as string),
    location: locationObj
      ? {
          campusZone: (locationObj.campusZone || "") as string,
          specificLocation: (locationObj.specificLocation || "") as string,
        }
      : undefined,
    dateTime: (raw.dateTime || raw.createdAt || new Date().toISOString()) as string,
    description: (raw.description || "") as string,
    uniqueMarks: (raw.uniqueMarks || "") as string,
    // Note: secretVerificationDetail is intentionally omitted by backend security rules
    secretVerificationHint: (raw.secretVerificationDetail || raw.secretVerificationHint || "") as string,
    reporterName: (raw.submitterName || raw.reporterName || "Anonymous") as string,
    submitterName: raw.submitterName as string | undefined,
    studentId: (raw.submitterStudentId || raw.studentId || "") as string,
    contactEmail: (raw.submitterEmail || raw.contactEmail || "") as string,
    contactPhone: (raw.submitterPhone || raw.contactPhone || "") as string,
    imageUrls: resolvedImageUrls,
    imagePaths: rawImagePaths,
    images: resolvedImageUrls.length > 0
      ? resolvedImageUrls.map((url: string, index: number) => ({
          id: `img-${index}-${Date.now()}`,
          name: url.split("/").pop() || `Photo ${index + 1}`,
          size: 0,
          previewUrl: url,
        }))
      : rawImages,
    createdAt: (raw.createdAt || new Date().toISOString()) as string,
    updatedAt: raw.updatedAt as string | undefined,
    status: (raw.status || "active") as "active" | "open" | "under_review" | "matched" | "claimed" | "resolved",
  };
}

/**
 * Check backend and MongoDB connectivity.
 */
export async function checkBackendHealth(): Promise<{
  isOnline: boolean;
  databaseStatus: string;
  message?: string;
}> {
  try {
    const res = await fetch(`${API_BASE}/api/health`, {
      method: "GET",
      cache: "no-store",
    });

    if (!res.ok) {
      return { isOnline: false, databaseStatus: "unhealthy" };
    }

    const data = await res.json();
    return {
      isOnline: true,
      databaseStatus: data.database?.status || "unknown",
      message: data.service,
    };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to reach backend server.";
    return {
      isOnline: false,
      databaseStatus: "disconnected",
      message,
    };
  }
}

/**
 * Fetch items list from backend MongoDB with optional filters.
 */
export async function fetchItems(filters?: {
  type?: string;
  category?: string;
  status?: string;
  search?: string;
}): Promise<StoredItemReport[]> {
  const queryParams = new URLSearchParams();
  if (filters?.type && filters.type !== "all") queryParams.append("type", filters.type);
  if (filters?.category && filters.category !== "all") queryParams.append("category", filters.category);
  if (filters?.status && filters.status !== "all") queryParams.append("status", filters.status);
  if (filters?.search && filters.search.trim()) queryParams.append("search", filters.search.trim());

  const url = `${API_BASE}/api/items${queryParams.toString() ? `?${queryParams.toString()}` : ""}`;

  const res = await fetch(url, {
    method: "GET",
    headers: {
      "Accept": "application/json",
    },
    cache: "no-store",
  });

  if (!res.ok) {
    let errMessage = `Error ${res.status}: Failed to fetch items`;
    try {
      const errJson = await res.json();
      if (errJson.message) errMessage = errJson.message;
    } catch {}
    throw new Error(errMessage);
  }

  const json = await res.json();
  if (!json.success || !Array.isArray(json.data)) {
    throw new Error("Invalid API response format from backend.");
  }

  return json.data.map((item: Record<string, unknown>) => normalizeItemReport(item));
}

/**
 * Submit a new item report using FormData (supporting image files).
 */
export async function submitItemReport(formData: FormData, token?: string): Promise<StoredItemReport> {
  const headers: Record<string, string> = {};
  if (token && token !== "__cookie_session__") {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}/api/items`, {
    method: "POST",
    headers,
    credentials: "include",
    cache: "no-store",
    body: formData,
  });

  const json = await res.json();

  if (!res.ok || !json.success) {
    handleAuthFailureStatus(res.status);
    const errorMsg = json.message || (json.errors ? json.errors.join(", ") : "Failed to create report");
    throw new Error(errorMsg);
  }

  return normalizeItemReport(json.data as Record<string, unknown>);
}

/**
 * Fetch a single item report by ID.
 */
export async function fetchItemById(id: string): Promise<StoredItemReport> {
  const res = await fetch(`${API_BASE}/api/items/${id}`, {
    method: "GET",
    headers: {
      "Accept": "application/json",
    },
    cache: "no-store",
  });

  const json = await res.json();

  if (!res.ok || !json.success) {
    throw new Error(json.message || `Failed to fetch item ${id}`);
  }

  return normalizeItemReport(json.data as Record<string, unknown>);
}

/**
 * Fetch explainable AI matches for a specific Lost item report.
 */
export async function fetchMatchesForItem(
  id: string,
  topK = 5
): Promise<import("../types/item").MatchResponse> {
  const headers: Record<string, string> = {
    "Accept": "application/json",
  };
  if (typeof window !== "undefined") {
    const token = sessionStorage.getItem("findit_auth_token");
    if (token && token !== "__cookie_session__") {
      headers["Authorization"] = `Bearer ${token}`;
    }
  }

  const res = await fetch(`${API_BASE}/api/items/${id}/matches?topK=${topK}`, {
    method: "GET",
    headers,
    credentials: "include",
    cache: "no-store",
  });

  const json = await res.json();

  if (!res.ok || !json.success) {
    handleAuthFailureStatus(res.status);
    throw new Error(json.message || `Failed to fetch AI matches for report ${id}`);
  }

  return json;
}

// ==========================================
// Day 4: Authentication & Claims API Client
// ==========================================

import { UserProfile, AuthResponse, Claim, CreateClaimPayload, ClaimStatus, NotificationItem, NotificationsResponse } from "../types/item";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export const COOKIE_SESSION_TOKEN = "__cookie_session__";

function buildAuthHeaders(
  token?: string | null,
  extra: Record<string, string> = {}
): Record<string, string> {
  const headers: Record<string, string> = { ...extra };
  if (token && token !== COOKIE_SESSION_TOKEN) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  return headers;
}

function handleAuthFailureStatus(status: number) {
  if (status === 401 && typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("findit:session-invalidated", { detail: { status } }));
  }
}

/**
 * Register a new student account.
 */
export async function registerUser(userData: {
  name: string;
  email: string;
  password: string;
  studentId?: string;
  phone?: string;
}): Promise<AuthResponse> {
  const res = await fetch(`${API_BASE}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(userData),
  });

  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new ApiError(json.message || "Registration failed.", res.status);
  }

  return json;
}

/**
 * Securely invalidates the current JWT session token on the backend blacklist and clears auth cookies.
 */
export async function logoutUser(token?: string | null): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/api/auth/logout`, {
      method: "POST",
      headers: buildAuthHeaders(token, {
        "Content-Type": "application/json",
      }),
      credentials: "include",
      cache: "no-store",
      keepalive: true,
    });
    return res.ok;
  } catch (err) {
    console.warn("Session logout notice:", err);
    return false;
  }
}

/**
 * Authenticate existing user with email and password.
 */
export async function loginUser(credentials: {
  email: string;
  password: string;
}): Promise<AuthResponse> {
  const res = await fetch(`${API_BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(credentials),
  });

  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new ApiError(json.message || "Invalid email or password.", res.status);
  }

  return json;
}

/**
 * Authenticate or register a user via Google Sign-In.
 * credential = Google ID Token from GIS one-tap flow.
 * Backend checks idToken | credential | token — we send all three so it always finds it.
 */
export async function googleLoginUser(payload?: {
  credential?: string;
  accessToken?: string;
  email?: string;
  name?: string;
}): Promise<AuthResponse> {
  // Map credential -> idToken so backend finds it under any field name it checks
  const body: Record<string, string | undefined> = {
    ...(payload || {}),
    idToken: payload?.credential,
    credential: payload?.credential,
    token: payload?.credential,
    accessToken: payload?.accessToken,
  };

  const res = await fetch(`${API_BASE}/api/auth/google`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(body),
  });

  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new ApiError(json.message || "Google sign-in failed.", res.status);
  }

  return json;
}

/**
 * Fetch profile for the currently authenticated user directly from backend.
 */
export async function fetchCurrentUser(
  token?: string | null,
  signal?: AbortSignal
): Promise<UserProfile> {
  const res = await fetch(`${API_BASE}/api/auth/me`, {
    method: "GET",
    headers: buildAuthHeaders(token, {
      Accept: "application/json",
    }),
    credentials: "include",
    cache: "no-store",
    signal,
  });

  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new ApiError(json.message || "Failed to fetch user profile.", res.status);
  }

  return json.user;
}

/**
 * Submit an ownership claim for a found item.
 */
export async function submitClaim(
  payload: CreateClaimPayload,
  token: string
): Promise<{ success: boolean; message: string; data: Partial<Claim> }> {
  const res = await fetch(`${API_BASE}/api/claims`, {
    method: "POST",
    headers: buildAuthHeaders(token, {
      "Content-Type": "application/json",
    }),
    credentials: "include",
    cache: "no-store",
    body: JSON.stringify(payload),
  });

  const json = await res.json();
  if (!res.ok || !json.success) {
    handleAuthFailureStatus(res.status);
    throw new ApiError(json.message || "Failed to submit ownership claim.", res.status);
  }

  return json;
}

/**
 * Fetch all claims filed by the currently authenticated student.
 */
export async function fetchMyClaims(token: string, signal?: AbortSignal): Promise<Claim[]> {
  const res = await fetch(`${API_BASE}/api/claims/my-claims`, {
    method: "GET",
    headers: buildAuthHeaders(token, {
      Accept: "application/json",
    }),
    credentials: "include",
    cache: "no-store",
    signal,
  });

  const json = await res.json();
  if (!res.ok || !json.success) {
    handleAuthFailureStatus(res.status);
    throw new ApiError(json.message || "Failed to retrieve your claims.", res.status);
  }

  return json.data || [];
}

/**
 * Fetch all claims for admin review.
 */
export async function fetchAdminClaims(
  token: string,
  status?: string,
  signal?: AbortSignal
): Promise<{ total: number; data: Claim[] }> {
  const query = status && status !== "all" ? `?status=${status}` : "";
  const res = await fetch(`${API_BASE}/api/claims${query}`, {
    method: "GET",
    headers: buildAuthHeaders(token, {
      Accept: "application/json",
    }),
    credentials: "include",
    cache: "no-store",
    signal,
  });

  const json = await res.json();
  if (!res.ok || !json.success) {
    handleAuthFailureStatus(res.status);
    throw new ApiError(json.message || "Failed to fetch claims for administrative review.", res.status);
  }

  return { total: json.total || 0, data: json.data || [] };
}

/**
 * Approve or reject a claim (Admin only).
 */
export async function updateClaimStatus(
  claimId: string,
  status: ClaimStatus,
  reviewNotes: string,
  token: string
): Promise<{ success: boolean; message: string; data: { claim: Claim; itemStatus: string } }> {
  const res = await fetch(`${API_BASE}/api/claims/${claimId}/status`, {
    method: "PATCH",
    headers: buildAuthHeaders(token, {
      "Content-Type": "application/json",
    }),
    credentials: "include",
    cache: "no-store",
    body: JSON.stringify({ status, reviewNotes }),
  });

  const json = await res.json();
  if (!res.ok || !json.success) {
    handleAuthFailureStatus(res.status);
    throw new ApiError(json.message || "Failed to update claim review status.", res.status);
  }

  return json;
}

// ==========================================
// Day 5: Notifications API Client
// ==========================================

/**
 * Fetch notifications for the authenticated user.
 */
export async function fetchNotifications(
  token: string,
  unreadOnly = false
): Promise<NotificationsResponse> {
  const query = unreadOnly ? "?unreadOnly=true" : "";
  const res = await fetch(`${API_BASE}/api/notifications${query}`, {
    method: "GET",
    headers: buildAuthHeaders(token, {
      Accept: "application/json",
    }),
    credentials: "include",
    cache: "no-store",
  });

  const json = await res.json();
  if (!res.ok || !json.success) {
    handleAuthFailureStatus(res.status);
    throw new ApiError(json.message || "Failed to fetch notifications.", res.status);
  }

  return json;
}

/**
 * Mark a single notification as read.
 */
export async function markNotificationAsRead(
  notificationId: string,
  token: string
): Promise<{ success: boolean; unreadCount: number; data: NotificationItem }> {
  const res = await fetch(`${API_BASE}/api/notifications/${notificationId}/read`, {
    method: "PATCH",
    headers: buildAuthHeaders(token, {
      Accept: "application/json",
    }),
    credentials: "include",
    cache: "no-store",
  });

  const json = await res.json();
  if (!res.ok || !json.success) {
    handleAuthFailureStatus(res.status);
    throw new ApiError(json.message || "Failed to mark notification as read.", res.status);
  }

  return json;
}

/**
 * Mark all unread notifications as read.
 */
export async function markAllNotificationsAsRead(
  token: string
): Promise<{ success: boolean; unreadCount: number }> {
  const res = await fetch(`${API_BASE}/api/notifications/read-all`, {
    method: "PATCH",
    headers: buildAuthHeaders(token, {
      Accept: "application/json",
    }),
    credentials: "include",
    cache: "no-store",
  });

  const json = await res.json();
  if (!res.ok || !json.success) {
    handleAuthFailureStatus(res.status);
    throw new ApiError(json.message || "Failed to mark all notifications as read.", res.status);
  }

  return json;
}

/**
 * Generate AI-powered zero-knowledge ownership verification challenges (Groq LLM / Security Engine).
 */
export async function generateVerificationChallenges(item: {
  title?: string;
  description?: string;
  category?: string;
  brand?: string;
  uniqueMarks?: string;
}): Promise<{ success: boolean; source: string; challenges: string[] }> {
  const res = await fetch(`${API_BASE}/api/items/generate-challenge`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(item),
  });

  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.message || "Failed to generate verification challenges.");
  }

  return json;
}



/**
 * Fetch active and baseline multimodal AI weights + ground-truth stats.
 */
export async function getAIWeights(): Promise<{
  success: boolean;
  currentWeights: Record<string, number>;
  initialWeights: Record<string, number>;
  feedbackStats: {
    totalFeedbackCount: number;
    positiveMatches: number;
    negativeMatches: number;
    acceptanceRate: number;
  };
}> {
  const res = await fetch(`${API_BASE}/api/items/weights`, {
    cache: "no-store",
  });
  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.message || "Failed to fetch weights.");
  }
  return json;
}

/**
 * Dynamically tune matching weights in real-time.
 */
export async function tuneAIWeights(weights: Record<string, number>): Promise<{
  success: boolean;
  message: string;
  activeWeights: Record<string, number>;
}> {
  const token =
    typeof window !== "undefined" ? sessionStorage.getItem("findit_auth_token") : null;
  const res = await fetch(`${API_BASE}/api/items/weights/tune`, {
    method: "POST",
    headers: buildAuthHeaders(token, { "Content-Type": "application/json" }),
    credentials: "include",
    cache: "no-store",
    body: JSON.stringify({ weights }),
  });
  const json = await res.json();
  if (!res.ok || !json.success) {
    handleAuthFailureStatus(res.status);
    throw new ApiError(json.detail || json.message || "Failed to tune weights.", res.status);
  }
  return json;
}

/**
 * Reset weights back to default baseline.
 */
export async function resetAIWeights(): Promise<{
  success: boolean;
  message: string;
  activeWeights: Record<string, number>;
}> {
  const token =
    typeof window !== "undefined" ? sessionStorage.getItem("findit_auth_token") : null;
  const res = await fetch(`${API_BASE}/api/items/weights/reset`, {
    method: "POST",
    headers: buildAuthHeaders(token, { Accept: "application/json" }),
    credentials: "include",
    cache: "no-store",
  });
  const json = await res.json();
  if (!res.ok || !json.success) {
    handleAuthFailureStatus(res.status);
    throw new ApiError(json.message || "Failed to reset weights.", res.status);
  }
  return json;
}

/**
 * Submit positive/negative match verification feedback for continuous learning.
 */
export async function submitMatchFeedback(payload: {
  lostItemId: string;
  candidateItemId: string;
  feedbackType: "confirmed_match" | "accepted_claim" | "rejected_claim" | "false_match";
  reportedScore?: number;
  notes?: string;
}): Promise<{ success: boolean; message: string }> {
  const token =
    typeof window !== "undefined" ? sessionStorage.getItem("findit_auth_token") : null;
  const res = await fetch(`${API_BASE}/api/items/match-feedback`, {
    method: "POST",
    headers: buildAuthHeaders(token, { "Content-Type": "application/json" }),
    credentials: "include",
    cache: "no-store",
    body: JSON.stringify(payload),
  });
  const json = await res.json();
  if (!res.ok || !json.success) {
    handleAuthFailureStatus(res.status);
  }
  return json;
}

/**
 * Inspect live cache telemetry and fallback mechanisms across services.
 */
export async function getAICacheTelemetry(): Promise<Record<string, unknown>> {
  const token =
    typeof window !== "undefined" ? sessionStorage.getItem("findit_auth_token") : null;
  const res = await fetch(`${API_BASE}/api/items/cache-telemetry`, {
    headers: buildAuthHeaders(token, { Accept: "application/json" }),
    credentials: "include",
    cache: "no-store",
  });
  if (!res.ok) {
    throw new ApiError("Cache telemetry unavailable.", res.status);
  }
  return res.json();
}


export interface RealValidationPairRecord {
  lost_id: string;
  lost_title: string;
  lost_desc?: string;
  lost_img?: string;
  found_id: string;
  found_title: string;
  found_desc?: string;
  found_img?: string;
  brand?: string;
  is_ground_truth: boolean;
  category: string;
  sub_scores: {
    visual: number;
    textual: number;
    location: number;
    time: number;
    attribute: number;
  };
  combined_score: number;
}

export interface BenchmarkAblationMetrics {
  MRR: number;
  n_queries: number;
  "R@1": number;
  "P@1": number;
  "R@3": number;
  "P@3": number;
  "R@5": number;
  "P@5": number;
  "R@10": number;
  "P@10": number;
}

export interface BenchmarkSummaryResponse {
  success: boolean;
  datasetInfo: {
    totalPairs: number;
    positiveGroundTruthPairs: number;
    candidatePoolSize?: number;
    researchItemsCount?: number;
    researchLostQueries?: number;
    researchFoundGallery?: number;
    researchSplitCounts?: { train: number; validation: number; test: number };
    syntheticPairsCount?: number;
    categoriesCount: number;
    vectorDimensions: {
      visualOpenCLIP: number;
      textSentenceTransformers: number;
    };
  };
  weightsComparison: {
    baseline: {
      visual: number;
      textual: number;
      location: number;
      time: number;
      attribute: number;
    };
    tuned: {
      visual: number;
      textual: number;
      location: number;
      time: number;
      attribute: number;
    };
    researchThreeFactorTuned?: {
      visual: number;
      textual: number;
      attribute: number;
    };
    simplexEvaluationsCount: number;
    tuningRationale: string;
  };
  irMetrics: {
    mrr: number;
    nQueries?: number;
    recallAt1?: number;
    precisionAt1?: number;
    recallAt3?: number;
    precisionAt3?: number;
    recallAt5?: number;
    precisionAt5?: number;
    recallAt10?: number;
    precisionAt10?: number;
    testSplit?: {
      nQueries: number;
      mrr: number;
      recallAt1: number;
      precisionAt1: number;
      recallAt3: number;
      precisionAt3: number;
      recallAt5: number;
      precisionAt5: number;
    };
  };
  ablationStudy?: Record<string, BenchmarkAblationMetrics> | null;
  ablationTestSplit?: Record<string, BenchmarkAblationMetrics> | null;
  thresholdSensitivity: Array<{
    threshold: number;
    precision: number;
    recall: number;
    f1_score: number;
    tp: number;
    fp: number;
    tn: number;
    fn: number;
  }>;
  efficiencyGuards: {
    embeddingCaching: string;
    batchInference: string;
    missingModalityDegradation: string;
  };
  realValidationData?: {
    dataset_name?: string;
    description?: string;
    total_pairs?: number;
    positive_pairs?: number;
    negative_pairs?: number;
    ranking_metrics?: {
      top1_accuracy: number;
      top3_accuracy: number;
      top5_accuracy: number;
      mrr: number;
      precision_at_1?: number;
      precision_at_3?: number;
      precision_at_5?: number;
      recall_at_1?: number;
      recall_at_3?: number;
      recall_at_5?: number;
    };
    ablation_5_factor?: Record<
      string,
      {
        MRR: number;
        n_queries: number;
        "R@1": number;
        "P@1": number;
        "R@3": number;
        "P@3": number;
        "R@5": number;
        "P@5": number;
      }
    >;
    classification_metrics?: {
      decision_threshold: number;
      precision: number;
      recall: number;
      f1_score: number;
      confusion_matrix: { tp: number; fp: number; tn: number; fn: number };
    };
    threshold_sensitivity?: Array<{
      threshold: number;
      precision: number;
      recall: number;
      f1_score: number;
      tp: number;
      fp: number;
      tn: number;
      fn: number;
    }>;
    score_distribution?: {
      mean_positive_score: number;
      mean_negative_score: number;
      separation_margin: number;
    };
    weights_used?: {
      visual: number;
      textual: number;
      location: number;
      time: number;
      attribute: number;
    };
    sample_top_pairs?: RealValidationPairRecord[];
  } | null;
}

/**
 * Fetch Academic IR Benchmark metrics, weight grid-search tuning, and threshold evaluation.
 */
export async function fetchBenchmarkSummary(): Promise<BenchmarkSummaryResponse> {
  const res = await fetch(`${API_BASE}/api/items/benchmark/summary`, {
    method: "GET",
    headers: { Accept: "application/json" },
    cache: "no-store",
  });

  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.message || "Failed to load academic benchmark summary.");
  }

  return json;
}

export interface ClaimAiExplanationResponse {
  success: boolean;
  claimId: string;
  matchScore: number;
  matchScoreNormalized: number;
  subScores: {
    visual: number | null;
    textual: number | null;
    location: number | null;
    time: number | null;
    attribute: number | null;
  };
  effectiveWeights: Record<string, number>;
  visualCues: string[];
  textualCues: string[];
  topKeywordsShared?: string[];
  explanation: string;
  humanVerificationGuidance: string;
  fallback?: boolean;
}

/**
 * Fetch explainable AI match output (sub-scores & top visual/textual cues) for an admin reviewing a claim.
 */
export async function fetchClaimAiExplanation(
  claimId: string,
  token: string
): Promise<ClaimAiExplanationResponse> {
  const res = await fetch(`${API_BASE}/api/claims/${claimId}/ai-explanation`, {
    method: "GET",
    headers: buildAuthHeaders(token, {
      Accept: "application/json",
    }),
    credentials: "include",
    cache: "no-store",
  });

  const json = await res.json();
  if (!res.ok || !json.success) {
    handleAuthFailureStatus(res.status);
    throw new ApiError(json.message || "Failed to generate AI explanation for this claim.", res.status);
  }

  return json;
}


export interface ChatMessageItem {
  _id: string;
  claimId: string;
  itemId?: string;
  senderRole: "claimant" | "finder" | "admin";
  senderAlias: string;
  message: string;
  createdAt: string;
}

/**
 * Fetch anonymous mediation chat messages for an ownership claim.
 */
export async function fetchClaimMessages(
  claimId: string,
  token: string
): Promise<ChatMessageItem[]> {
  const res = await fetch(`${API_BASE}/api/claims/${claimId}/messages`, {
    headers: buildAuthHeaders(token, {
      Accept: "application/json",
    }),
    credentials: "include",
    cache: "no-store",
  });
  const json = await res.json();
  if (!res.ok || !json.success) {
    handleAuthFailureStatus(res.status);
    throw new ApiError(json.message || "Failed to load messages.", res.status);
  }
  return json.data || [];
}

/**
 * Send an anonymous handover coordination message.
 */
export async function sendClaimMessage(
  claimId: string,
  message: string,
  token: string
): Promise<ChatMessageItem> {
  const res = await fetch(`${API_BASE}/api/claims/${claimId}/messages`, {
    method: "POST",
    headers: buildAuthHeaders(token, {
      "Content-Type": "application/json",
      Accept: "application/json",
    }),
    credentials: "include",
    cache: "no-store",
    body: JSON.stringify({ message }),
  });
  const json = await res.json();
  if (!res.ok || !json.success) {
    handleAuthFailureStatus(res.status);
    throw new ApiError(json.message || "Failed to send message.", res.status);
  }
  return json.data;
}
