import { NextRequest, NextResponse } from "next/server";
import {
  ensureItemEmbedding,
  generateObjectId,
  getStore,
  rankMatchesForLostItem,
  sanitizePublicItem,
  StoredItemRecord,
  verifyAuthToken,
} from "@/lib/serverStore";

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/jpg"]);
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const MAX_IMAGES = 4;

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const typeParam = (searchParams.get("type") || searchParams.get("reportType") || "").toLowerCase();
  const categoryParam = (searchParams.get("category") || "").toLowerCase();
  const statusParam = (searchParams.get("status") || "").toLowerCase();
  const searchParam = (searchParams.get("search") || "").trim().toLowerCase();

  const store = getStore();
  let items = [...store.items];

  if (typeParam && typeParam !== "all") {
    items = items.filter((item) => item.type === typeParam);
  }
  if (categoryParam && categoryParam !== "all") {
    items = items.filter((item) => item.category.toLowerCase() === categoryParam);
  }
  if (statusParam && statusParam !== "all") {
    items = items.filter((item) => item.status.toLowerCase() === statusParam);
  }
  if (searchParam) {
    items = items.filter((item) => {
      const hay = `${item.title} ${item.description} ${item.brand} ${item.location.specificLocation}`.toLowerCase();
      return hay.includes(searchParam);
    });
  }

  items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  return NextResponse.json(
    {
      success: true,
      count: items.length,
      data: items.map(sanitizePublicItem),
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}

export async function POST(req: NextRequest) {
  const auth = verifyAuthToken(req.headers.get("authorization"));
  if (!auth) {
    return NextResponse.json(
      { success: false, message: "Authentication required to submit a report." },
      { status: 401 }
    );
  }

  try {
    const contentType = req.headers.get("content-type") || "";
    const imageUrls: string[] = [];
    const imagePaths: string[] = [];
    const fields: Record<string, string> = {};

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const uploadedFiles = formData.getAll("images").filter((v): v is File => v instanceof File && v.size > 0);

      if (uploadedFiles.length > MAX_IMAGES) {
        return NextResponse.json(
          { success: false, message: `You can upload a maximum of ${MAX_IMAGES} images.` },
          { status: 400 }
        );
      }

      for (const file of uploadedFiles) {
        if (!ALLOWED_TYPES.has(file.type)) {
          return NextResponse.json(
            { success: false, message: `Unsupported image format: ${file.type || file.name}.` },
            { status: 400 }
          );
        }
        if (file.size > MAX_IMAGE_SIZE) {
          return NextResponse.json(
            { success: false, message: `File "${file.name}" exceeds the 5MB limit per image.` },
            { status: 400 }
          );
        }
        const buffer = Buffer.from(await file.arrayBuffer());
        imageUrls.push(`data:${file.type};base64,${buffer.toString("base64")}`);
        imagePaths.push(`uploads/${file.name}`);
      }

      formData.forEach((value, key) => {
        if (typeof value === "string") {
          fields[key] = value;
        }
      });
    } else {
      const jsonBody = (await req.json()) as Record<string, unknown>;
      if (Array.isArray(jsonBody.imageUrls)) {
        for (const u of jsonBody.imageUrls) {
          if (typeof u === "string" && u.trim()) imageUrls.push(u.trim());
        }
      }
      for (const [k, v] of Object.entries(jsonBody)) {
        if (typeof v === "string") fields[k] = v;
      }
      if (jsonBody.location && typeof jsonBody.location === "object") {
        const loc = jsonBody.location as Record<string, unknown>;
        if (typeof loc.campusZone === "string") fields.campusLocation = loc.campusZone;
        if (typeof loc.specificLocation === "string") fields.specificLocation = loc.specificLocation;
      }
    }

    const effectiveType = (fields.type || fields.reportType || "").toLowerCase();
    if (effectiveType !== "lost" && effectiveType !== "found") {
      return NextResponse.json(
        { success: false, message: "Report type must be 'lost' or 'found'." },
        { status: 400 }
      );
    }

    const title = (fields.title || "").trim();
    const description = (fields.description || "").trim();
    if (title.length < 3 || description.length < 10) {
      return NextResponse.json(
        { success: false, message: "Title and a detailed description are required." },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();
    const campusZone = (fields.campusZone || fields["location[campusZone]"] || fields.campusLocation || "syl_zinda").trim();
    const specificLocation = (fields.specificLocation || fields["location[specificLocation]"] || "Sylhet City Hub").trim();

    const newItem: StoredItemRecord = {
      _id: generateObjectId(),
      type: effectiveType,
      title,
      category: (fields.category || "other").toLowerCase().trim(),
      brand: (fields.brand || "").trim(),
      primaryColor: (fields.primaryColor || "Black").trim(),
      secondaryColor: (fields.secondaryColor || "None").trim(),
      description,
      uniqueMarks: (fields.uniqueMarks || "").trim(),
      secretVerificationDetail: (fields.secretVerificationDetail || fields.secretVerificationHint || "").trim(),
      location: {
        campusZone,
        specificLocation,
      },
      dateTime: fields.dateTime ? new Date(fields.dateTime).toISOString() : now,
      imageUrls,
      imagePaths,
      submitterId: auth.user._id,
      submitterName: auth.user.name || (fields.submitterName || fields.reporterName || "Citizen").trim(),
      submitterStudentId: auth.user.studentId || (fields.submitterStudentId || fields.studentId || "").trim(),
      submitterEmail: auth.user.email || (fields.submitterEmail || fields.contactEmail || "").trim(),
      submitterPhone: auth.user.phone || (fields.submitterPhone || fields.contactPhone || "").trim(),
      status: "active",
      createdAt: now,
      updatedAt: now,
    };

    const store = getStore();
    ensureItemEmbedding(newItem);
    store.items.unshift(newItem);

    // Proactively notify user if lost item already matches existing found item >= 70%
    if (newItem.type === "lost") {
      const topMatches = rankMatchesForLostItem(newItem, 3).filter((m) => m.matchScore >= 70);
      for (const m of topMatches) {
        store.notifications.unshift({
          _id: generateObjectId(),
          userId: auth.user._id,
          type: "match_alert",
          title: "High-Confidence AI Match Identified",
          message: `Multimodal AI found a ${m.matchScore}% match for your lost item "${newItem.title}".`,
          relatedItemId: m.itemId,
          relatedClaimId: null,
          matchScore: m.matchScore,
          isRead: false,
          createdAt: now,
          updatedAt: now,
        });
      }
    }

    return NextResponse.json(
      {
        success: true,
        message: "Item report created successfully.",
        embedding: {
          status: "stored",
          hasImageEmbedding: imageUrls.length > 0,
          hasTextEmbedding: true,
        },
        data: sanitizePublicItem(newItem),
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { success: false, message: "Internal server error while saving item report." },
      { status: 500 }
    );
  }
}
