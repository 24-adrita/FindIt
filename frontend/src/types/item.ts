export type ReportType = "lost" | "found";

export type ItemCategory =
  | "electronics"
  | "id_cards"
  | "keys"
  | "bags_wallets"
  | "clothing"
  | "books_notes"
  | "bottles_accessories"
  | "other";

export interface CampusLocation {
  id: string;
  name: string;
  zone: string;
  lat?: number;
  lng?: number;
}

export interface UploadedImage {
  id: string;
  name: string;
  size: number;
  previewUrl: string;
  file?: File;
}

export interface ItemReportFormData {
  reportType: ReportType;
  title: string;
  category: ItemCategory;
  brand: string;
  primaryColor: string;
  secondaryColor: string;
  campusLocation: string;
  specificLocation: string;
  dateTime: string;
  description: string;
  uniqueMarks: string;
  secretVerificationHint: string;
  reporterName: string;
  studentId: string;
  contactEmail: string;
  contactPhone: string;
  images: UploadedImage[];
}

export interface StoredItemReport {
  id: string;
  _id?: string;
  type?: ReportType;
  reportType: ReportType;
  title: string;
  category: ItemCategory;
  brand: string;
  primaryColor: string;
  secondaryColor: string;
  campusLocation: string;
  specificLocation: string;
  location?: {
    campusZone: string;
    specificLocation: string;
  };
  dateTime: string;
  description: string;
  uniqueMarks?: string;
  secretVerificationHint?: string;
  secretVerificationDetail?: string;
  reporterName?: string;
  submitterName?: string;
  studentId?: string;
  submitterStudentId?: string;
  contactEmail?: string;
  submitterEmail?: string;
  contactPhone?: string;
  submitterPhone?: string;
  images: UploadedImage[];
  imageUrls?: string[];
  imagePaths?: string[];
  createdAt: string;
  updatedAt?: string;
  status: "open" | "active" | "under_review" | "matched" | "claimed" | "resolved";
}

export const CAMPUS_LOCATIONS: CampusLocation[] = [
  // Sylhet City Hubs & Neighborhoods
  { id: "syl_zinda", name: "Zindabazar (Al-Hamra / Blue Water)", zone: "Central Sylhet", lat: 24.8949, lng: 91.8687 },
  { id: "syl_amber", name: "Amberkhana Point", zone: "North Central Sylhet", lat: 24.9037, lng: 91.8706 },
  { id: "syl_bandar", name: "Bandarbazar & Keane Bridge", zone: "Surma Riverfront", lat: 24.8898, lng: 91.8690 },
  { id: "syl_rail_bus", name: "Kadamtali Terminal & Railway Station", zone: "South Sylhet", lat: 24.8770, lng: 91.8715 },
  { id: "syl_shibganj", name: "Shibganj & Tilagarh", zone: "East Sylhet", lat: 24.8990, lng: 91.9050 },
  { id: "syl_subidbazar", name: "Subidbazar & Madina Market", zone: "West Sylhet", lat: 24.9022, lng: 91.8565 },
  { id: "syl_sust", name: "Kumargaon & Akhalia", zone: "Northwest Sylhet", lat: 24.9172, lng: 91.8319 },
  { id: "syl_mu", name: "Bateshwar Area (Tamabil Road)", zone: "East Sylhet", lat: 24.8988, lng: 91.9715 },
  { id: "syl_upashahar", name: "Shahjalal Upashahar", zone: "East-Central Sylhet", lat: 24.8870, lng: 91.8850 },
  { id: "syl_osmani_med", name: "MAG Osmani Medical & Rikabibazar", zone: "Medical Area", lat: 24.8980, lng: 91.8540 },
  { id: "syl_dargah", name: "Shah Jalal Dargah Gate", zone: "Central Sylhet", lat: 24.9015, lng: 91.8720 },
  { id: "syl_airport", name: "Osmani International Airport (ZYL)", zone: "Airport Road", lat: 24.9632, lng: 91.8714 },
  { id: "other", name: "Other Area in Sylhet", zone: "Sylhet", lat: 24.8965, lng: 91.8750 },
];

const LOCATION_KEYWORD_MAP: { keywords: string[]; id: string }[] = [
  { keywords: ["zindabazar", "al-hamra", "blue water", "millennium", "city center"], id: "syl_zinda" },
  { keywords: ["amberkhana", "airport road"], id: "syl_amber" },
  { keywords: ["bandarbazar", "court point", "keane bridge", "surma river", "stu_union"], id: "syl_bandar" },
  { keywords: ["kadamtali", "railway", "bus terminal", "bus_stop"], id: "syl_rail_bus" },
  { keywords: ["shibganj", "tilagarh", "eidgah", "kumarpara", "dorm_east"], id: "syl_shibganj" },
  { keywords: ["subidbazar", "madina market", "pathantula"], id: "syl_subidbazar" },
  { keywords: ["sust", "shahjalal university", "kumargaon", "akhalia", "surma gate", "lib_main", "sci_eng"], id: "syl_sust" },
  { keywords: ["metropolitan", "bateshwar", "tamabil"], id: "syl_mu" },
  { keywords: ["upashahar", "dorm_west"], id: "syl_upashahar" },
  { keywords: ["osmani medical", "hospital", "medical", "rikabibazar"], id: "syl_osmani_med" },
  { keywords: ["dargah", "dining_hall"], id: "syl_dargah" },
  { keywords: ["osmani international", "zyl", "zia", "airport"], id: "syl_airport" },
];

const LEGACY_LOCATION_LABELS: Record<string, string> = {
  lib_main: "Kumargaon Central Area",
  sci_eng: "Akhalia Area",
  dining_hall: "Dargah Gate Area",
  stu_union: "Bandarbazar Center",
  sports_rec: "Rikabibazar Stadium Area",
  dorm_east: "Shibganj Area",
  dorm_west: "Shahjalal Upashahar",
  auditorium: "Zindabazar Center",
  admin_bldg: "Court Point / Bandarbazar",
  bus_stop: "Kadamtali Bus Terminal",
  parking: "Sylhet Parking / Transit Area",
};

export function formatSylhetLocation(rawLocation?: string): string {
  if (!rawLocation) return "Sylhet";
  const raw = rawLocation.trim();
  const key = raw.toLowerCase();

  if (LEGACY_LOCATION_LABELS[key]) {
    return LEGACY_LOCATION_LABELS[key];
  }

  const exact = CAMPUS_LOCATIONS.find((l) => l.id.toLowerCase() === key);
  if (exact) {
    return exact.name.split(" (")[0];
  }

  return raw
    .split(" (")[0]
    .replace(/\s+Commercial Center$/i, "")
    .trim();
}

export function resolveCampusLocation(rawLocation?: string, specificLocation?: string): CampusLocation {
  const fallback = CAMPUS_LOCATIONS[CAMPUS_LOCATIONS.length - 1];
  const combined = `${rawLocation || ""} ${specificLocation || ""}`.trim().toLowerCase();
  if (!combined) return fallback;

  const rawNorm = (rawLocation || "").trim().toLowerCase();
  const byId = CAMPUS_LOCATIONS.find((l) => l.id.toLowerCase() === rawNorm);
  if (byId) return byId;

  const byName = CAMPUS_LOCATIONS.find(
    (l) => l.id !== "other" && (l.name.toLowerCase().includes(rawNorm) || rawNorm.includes(l.name.split(" (")[0].toLowerCase()))
  );
  if (rawNorm && byName) return byName;

  for (const entry of LOCATION_KEYWORD_MAP) {
    if (entry.keywords.some((kw) => combined.includes(kw))) {
      const matched = CAMPUS_LOCATIONS.find((l) => l.id === entry.id);
      if (matched) return matched;
    }
  }

  return fallback;
}

export const ITEM_CATEGORIES: { id: ItemCategory; label: string; icon: string }[] = [
  { id: "electronics", label: "Electronics (Phones, Laptops, Earbuds)", icon: "Laptop" },
  { id: "id_cards", label: "NID, Passports, Driving Licenses & Cards", icon: "CreditCard" },
  { id: "keys", label: "Keys & Keychains", icon: "Key" },
  { id: "bags_wallets", label: "Wallets, Bags & Backpacks", icon: "Briefcase" },
  { id: "clothing", label: "Clothing, Jackets & Accessories", icon: "Shirt" },
  { id: "books_notes", label: "Documents, Books & Files", icon: "BookOpen" },
  { id: "bottles_accessories", label: "Bottles, Watches, Glasses & Everyday Carry", icon: "Coffee" },
  { id: "other", label: "Other Miscellaneous Items", icon: "HelpCircle" },
];

const CATEGORY_LABELS: Record<string, string> = {
  electronics: "Electronics",
  id_cards: "NID & Cards",
  keys: "Keys & Keychains",
  bags_wallets: "Wallets & Bags",
  clothing: "Clothing",
  books_notes: "Documents & Books",
  bottles_accessories: "Accessories",
  other: "Other Items",
};

export function formatItemCategory(category?: string): string {
  if (!category) return "Item";
  const key = category.trim().toLowerCase();
  return CATEGORY_LABELS[key] || category.replace(/_/g, " ");
}

export function formatMatchExplanation(text?: string): string {
  if (!text) return "";
  return text.replace(
    /\b(syl_[a-z0-9_]+|lib_main|sci_eng|dining_hall|stu_union|sports_rec|dorm_east|dorm_west|auditorium|admin_bldg|bus_stop|parking)\b/gi,
    (match) => formatSylhetLocation(match)
  );
}

export const COMMON_COLORS = [
  { name: "Black", hex: "#000000" },
  { name: "White", hex: "#ffffff" },
  { name: "Silver / Grey", hex: "#94a3b8" },
  { name: "Blue / Navy", hex: "#2563eb" },
  { name: "Red / Burgundy", hex: "#dc2626" },
  { name: "Green", hex: "#16a34a" },
  { name: "Yellow / Gold", hex: "#eab308" },
  { name: "Brown / Tan", hex: "#854d0e" },
  { name: "Purple / Pink", hex: "#c026d3" },
  { name: "Orange", hex: "#ea580c" },
];

export interface MatchCandidate {
  itemId: string;
  title: string;
  category: string;
  brand: string;
  primaryColor: string;
  campusZone: string;
  specificLocation: string;
  dateTime: string;
  imageUrls: string[];
  matchScore: number;
  matchScoreNormalized: number;
  scoreBreakdown: {
    visual: number | null;
    textual: number | null;
    location: number | null;
    time: number | null;
    attribute: number | null;
  };
  effectiveWeights: { [key: string]: number };
  availableModalities: string[];
  unavailableModalities: string[];
  explanation: string;
  subScores?: { [key: string]: number | null };
  visualCues?: string[];
  textualCues?: string[];
  topKeywordsShared?: string[];
  humanVerificationGuidance?: string;
  status: string;
  verificationNotice: string;
}

export interface MatchResponse {
  success: boolean;
  sourceItemId: string;
  sourceItemTitle: string;
  totalCandidatesEvaluated: number;
  matchesReturned?: number;
  matches: MatchCandidate[];
  message?: string;
}

// ==========================================
// Day 4: Authentication & Claims Interfaces
// ==========================================

export type UserRole = "student" | "admin";

export interface UserProfile {
  _id: string;
  name: string;
  email: string;
  avatar?: string;
  googleId?: string;
  studentId?: string;
  phone?: string;
  role: UserRole;
  createdAt?: string;
  updatedAt?: string;
}

export interface AuthResponse {
  success: boolean;
  message?: string;
  token?: string;
  user?: UserProfile;
}

export type ClaimStatus = "pending" | "approved" | "rejected";

export interface Claim {
  _id: string;
  claimantId: UserProfile | string;
  itemId: StoredItemReport | string;
  secretVerificationAnswer: string;
  proofDetails?: string;
  status: ClaimStatus;
  reviewedBy?: UserProfile | string | null;
  reviewedAt?: string | null;
  reviewNotes?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface CreateClaimPayload {
  itemId: string;
  secretVerificationAnswer: string;
  proofDetails?: string;
}

// ==========================================
// Day 5: Notification Interfaces
// ==========================================

export type NotificationType = "match_alert" | "claim_approved" | "claim_rejected" | "system";

export interface NotificationItem {
  _id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  relatedItemId?: StoredItemReport | string | null;
  relatedClaimId?: Claim | string | null;
  matchScore?: number | null;
  isRead: boolean;
  metadata?: Record<string, unknown>;
  createdAt: string;
  updatedAt?: string;
}

export interface NotificationsResponse {
  success: boolean;
  total: number;
  unreadCount: number;
  page: number;
  limit: number;
  data: NotificationItem[];
}

