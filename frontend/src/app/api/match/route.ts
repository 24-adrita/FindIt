import { NextRequest, NextResponse } from "next/server";
import {
  getStore,
  isValidObjectId,
  rankMatchesForLostItem,
  verifyAuthToken,
} from "@/lib/serverStore";

export async function POST(req: NextRequest) {
  const auth = verifyAuthToken(req.headers.get("authorization"));
  if (!auth) {
    return NextResponse.json({ success: false, message: "Unauthorized." }, { status: 401 });
  }

  try {
    const body = (await req.json()) as { lostItemId?: string; topK?: number };
    const { lostItemId, topK = 5 } = body;

    if (!lostItemId) {
      return NextResponse.json(
        { success: false, message: "Missing required field: lostItemId" },
        { status: 400 }
      );
    }
    if (!isValidObjectId(lostItemId)) {
      return NextResponse.json(
        { success: false, message: "Invalid lostItemId – must be a 24-character hex string" },
        { status: 400 }
      );
    }

    const store = getStore();
    const item = store.items.find((i) => i._id === lostItemId);
    if (!item) {
      return NextResponse.json({ success: false, message: "Lost item not found" }, { status: 404 });
    }
    if (item.type !== "lost") {
      return NextResponse.json(
        { success: false, message: 'Item type must be "lost" for matching' },
        { status: 400 }
      );
    }

    const matches = rankMatchesForLostItem(item, topK);
    return NextResponse.json({
      success: true,
      sourceItemId: item._id,
      sourceItemTitle: item.title,
      totalCandidatesEvaluated: store.items.filter((i) => i.type === "found").length,
      matchesReturned: matches.length,
      matches,
    });
  } catch {
    return NextResponse.json(
      { success: false, message: "Failed to run matching." },
      { status: 500 }
    );
  }
}
