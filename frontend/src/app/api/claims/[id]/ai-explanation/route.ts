import { NextRequest, NextResponse } from "next/server";
import {
  computePairMatch,
  getStore,
  isValidObjectId,
  verifyAuthToken,
} from "@/lib/serverStore";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = verifyAuthToken(req.headers.get("authorization"));
  if (!auth) {
    return NextResponse.json({ success: false, message: "Unauthorized." }, { status: 401 });
  }
  if (auth.user.role !== "admin") {
    return NextResponse.json(
      { success: false, message: "Forbidden: Admin privileges required." },
      { status: 403 }
    );
  }

  const { id } = await context.params;
  if (!isValidObjectId(id)) {
    return NextResponse.json(
      { success: false, message: "Invalid claim ID format." },
      { status: 400 }
    );
  }

  const store = getStore();
  const claim = store.claims.find((c) => c._id === id);
  if (!claim) {
    return NextResponse.json({ success: false, message: "Claim not found." }, { status: 404 });
  }

  const foundItem = store.items.find((i) => i._id === claim.itemId);
  if (!foundItem) {
    return NextResponse.json(
      { success: false, message: "Associated found item not found." },
      { status: 404 }
    );
  }

  let lostItem = store.items.find(
    (i) =>
      i.submitterId === claim.claimantId &&
      i.type === "lost" &&
      i.category === foundItem.category
  );

  if (!lostItem) {
    lostItem = store.items.find(
      (i) => i.submitterId === claim.claimantId && i.type === "lost"
    );
  }

  const queryItem = lostItem || {
    title: foundItem.title,
    category: foundItem.category,
    brand: foundItem.brand,
    primaryColor: foundItem.primaryColor,
    secondaryColor: foundItem.secondaryColor,
    description: `${claim.proofDetails} ${claim.secretVerificationAnswer}`,
    uniqueMarks: claim.secretVerificationAnswer,
    location: foundItem.location,
    dateTime: claim.createdAt,
    imageUrls: foundItem.imageUrls,
  };

  const matchDetail = computePairMatch(queryItem, foundItem);

  return NextResponse.json({
    success: true,
    claimId: claim._id,
    matchedLostReport: lostItem ? { id: lostItem._id, title: lostItem.title } : null,
    isSynthesizedFromProof: !lostItem,
    ...matchDetail,
  });
}
