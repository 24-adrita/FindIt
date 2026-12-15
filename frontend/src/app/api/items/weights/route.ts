import { NextResponse } from "next/server";
import { getStore } from "@/lib/serverStore";

export async function GET() {
  const store = getStore();
  return NextResponse.json({
    success: true,
    currentWeights: store.currentWeights,
    initialWeights: store.initialWeights,
    feedbackStats: store.feedbackStats,
  });
}
