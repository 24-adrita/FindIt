import { NextRequest, NextResponse } from "next/server";
import { getStore } from "@/lib/serverStore";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      feedbackType?: string;
      isApproved?: boolean;
    };

    const store = getStore();
    const isPositive =
      body.isApproved === true ||
      body.feedbackType === "confirmed_match" ||
      body.feedbackType === "accepted_claim";

    store.feedbackStats.totalFeedbackCount += 1;
    if (isPositive) {
      store.feedbackStats.positiveMatches += 1;
    } else {
      store.feedbackStats.negativeMatches += 1;
    }
    store.feedbackStats.acceptanceRate = Number(
      (
        (store.feedbackStats.positiveMatches / store.feedbackStats.totalFeedbackCount) *
        100
      ).toFixed(1)
    );

    return NextResponse.json({
      success: true,
      message: "Match feedback recorded for continuous evaluation.",
      feedbackStats: store.feedbackStats,
    });
  } catch {
    return NextResponse.json(
      { success: false, message: "Failed to record match feedback." },
      { status: 500 }
    );
  }
}
