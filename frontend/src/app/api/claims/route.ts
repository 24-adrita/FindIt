import { NextRequest, NextResponse } from "next/server";
import {
  generateObjectId,
  getStore,
  isValidObjectId,
  populateClaimForAdmin,
  verifyAuthToken,
} from "@/lib/serverStore";

export async function POST(req: NextRequest) {
  const auth = verifyAuthToken(req.headers.get("authorization"));
  if (!auth) {
    return NextResponse.json({ success: false, message: "Unauthorized." }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      itemId?: string;
      secretVerificationAnswer?: string;
      proofDetails?: string;
    };

    const itemId = (body.itemId || "").trim();
    const secretVerificationAnswer = (body.secretVerificationAnswer || "").trim();
    const proofDetails = (body.proofDetails || "").trim();

    if (!itemId) {
      return NextResponse.json(
        { success: false, message: "Target item ID is required." },
        { status: 400 }
      );
    }
    if (!isValidObjectId(itemId)) {
      return NextResponse.json(
        { success: false, message: "Invalid item ID format." },
        { status: 400 }
      );
    }
    if (!secretVerificationAnswer) {
      return NextResponse.json(
        { success: false, message: "Secret verification answer is required." },
        { status: 400 }
      );
    }
    if (!proofDetails) {
      return NextResponse.json(
        { success: false, message: "Proof and distinguishing details are required." },
        { status: 400 }
      );
    }

    const store = getStore();
    const item = store.items.find((i) => i._id === itemId);
    if (!item) {
      return NextResponse.json(
        { success: false, message: `Found item with ID "${itemId}" does not exist.` },
        { status: 404 }
      );
    }

    if (item.type !== "found") {
      return NextResponse.json(
        {
          success: false,
          message: `Item "${item.title}" is of type "${item.type}". Ownership claims can only be submitted for Found item reports.`,
        },
        { status: 400 }
      );
    }

    if (item.status === "claimed" || item.status === "resolved") {
      return NextResponse.json(
        {
          success: false,
          message: `This item has already been marked as "${item.status}" and is no longer available for claims.`,
        },
        { status: 400 }
      );
    }

    const existingPending = store.claims.find(
      (c) => c.claimantId === auth.user._id && c.itemId === item._id && c.status === "pending"
    );
    if (existingPending) {
      return NextResponse.json(
        {
          success: false,
          message:
            "You already have a pending claim submitted for this item. Please wait for an administrator to review your evidence.",
        },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();
    const newClaim = {
      _id: generateObjectId(),
      claimantId: auth.user._id,
      itemId: item._id,
      secretVerificationAnswer,
      proofDetails,
      status: "pending" as const,
      reviewedBy: null,
      reviewedAt: null,
      reviewNotes: "",
      createdAt: now,
      updatedAt: now,
    };

    store.claims.unshift(newClaim);

    // Notify admins of new claim
    for (const adminUser of store.users.filter((u) => u.role === "admin")) {
      store.notifications.unshift({
        _id: generateObjectId(),
        userId: adminUser._id,
        type: "system",
        title: "New Ownership Claim Submitted",
        message: `${auth.user.name} submitted an ownership claim for "${item.title}".`,
        relatedItemId: item._id,
        relatedClaimId: newClaim._id,
        matchScore: null,
        isRead: false,
        createdAt: now,
        updatedAt: now,
      });
    }

    return NextResponse.json(
      {
        success: true,
        message:
          "Ownership claim submitted successfully. Campus security will review your private evidence.",
        data: {
          _id: newClaim._id,
          claimantId: newClaim.claimantId,
          itemId: newClaim.itemId,
          status: newClaim.status,
          createdAt: newClaim.createdAt,
        },
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { success: false, message: "Internal server error while submitting claim." },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  const auth = verifyAuthToken(req.headers.get("authorization"));
  if (!auth) {
    return NextResponse.json({ success: false, message: "Unauthorized." }, { status: 401 });
  }
  if (auth.user.role !== "admin") {
    return NextResponse.json(
      { success: false, message: "Forbidden: Administrator privileges required." },
      { status: 403 }
    );
  }

  const { searchParams } = req.nextUrl;
  const statusParam = (searchParams.get("status") || "").toLowerCase();
  const pageNum = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(searchParams.get("limit") || "20", 10) || 20));
  const skip = (pageNum - 1) * limitNum;

  const store = getStore();
  let claims = [...store.claims];
  if (["pending", "approved", "rejected"].includes(statusParam)) {
    claims = claims.filter((c) => c.status === statusParam);
  }

  claims.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  const total = claims.length;
  const paged = claims.slice(skip, skip + limitNum).map(populateClaimForAdmin);

  return NextResponse.json({
    success: true,
    total,
    page: pageNum,
    totalPages: Math.ceil(total / limitNum) || 1,
    count: paged.length,
    data: paged,
  });
}
