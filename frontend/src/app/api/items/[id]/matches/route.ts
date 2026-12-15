import { NextRequest, NextResponse } from "next/server";
import {
  generateObjectId,
  getStore,
  isValidObjectId,
  rankMatchesForLostItem,
  WeightsVector,
} from "@/lib/serverStore";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const { searchParams } = req.nextUrl;
  const topK = parseInt(searchParams.get("topK") || "5", 10) || 5;

  let customWeights: Partial<WeightsVector> | undefined;
  const weightsParam = searchParams.get("weights");
  if (weightsParam) {
    try {
      customWeights = JSON.parse(weightsParam) as Partial<WeightsVector>;
    } catch {
      // ignore invalid weights json
    }
  }

  const store = getStore();
  const item = store.items.find((i) => i._id === id);

  if (!item) {
    if (!isValidObjectId(id)) {
      return NextResponse.json(
        { success: false, message: `Invalid item ID format: "${id}".` },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, message: `Item report with ID "${id}" was not found.` },
      { status: 404 }
    );
  }

  if (item.type !== "lost") {
    return NextResponse.json(
      {
        success: false,
        message: `Item "${id}" is of type "${item.type}". AI matching is initiated from Lost item reports.`,
      },
      { status: 400 }
    );
  }

  store.matchCacheMisses += 1;
  const matches = rankMatchesForLostItem(item, topK, customWeights);

  // Create high-confidence match notifications if submitter exists
  if (item.submitterId) {
    const now = new Date().toISOString();
    for (const m of matches.filter((cand) => cand.matchScore >= 70)) {
      const exists = store.notifications.some(
        (n) =>
          n.userId === item.submitterId &&
          n.type === "match_alert" &&
          n.relatedItemId === m.itemId
      );
      if (!exists) {
        store.notifications.unshift({
          _id: generateObjectId(),
          userId: item.submitterId,
          type: "match_alert",
          title: "High-Confidence AI Match Identified",
          message: `Multimodal AI found a ${m.matchScore}% match for your lost item "${item.title}". Review found candidate report.`,
          relatedItemId: m.itemId,
          relatedClaimId: null,
          matchScore: m.matchScore,
          isRead: false,
          createdAt: now,
          updatedAt: now,
        });
      }
    }
  }

  const totalCandidatesEvaluated = store.items.filter(
    (i) => i.type === "found" && i.status !== "resolved"
  ).length;

  return NextResponse.json({
    success: true,
    sourceItemId: item._id,
    sourceItemTitle: item.title,
    totalCandidatesEvaluated,
    matchesReturned: matches.length,
    matches,
  });
}
