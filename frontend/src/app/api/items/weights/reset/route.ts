import { NextResponse } from "next/server";
import { getStore } from "@/lib/serverStore";

export async function POST() {
  const store = getStore();
  store.currentWeights = { ...store.initialWeights };
  return NextResponse.json({
    success: true,
    message: "Weights reset to baseline defaults (0.40 / 0.25 / 0.15 / 0.10 / 0.10).",
    activeWeights: store.currentWeights,
  });
}
