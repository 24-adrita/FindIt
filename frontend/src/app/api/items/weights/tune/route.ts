import { NextRequest, NextResponse } from "next/server";
import { getStore, WeightsVector } from "@/lib/serverStore";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { weights?: Partial<WeightsVector> };
    const w = body.weights;
    if (!w) {
      return NextResponse.json(
        { success: false, message: "Weights payload is required." },
        { status: 400 }
      );
    }

    const updated: WeightsVector = {
      visual: Number(w.visual ?? 0),
      textual: Number(w.textual ?? 0),
      location: Number(w.location ?? 0),
      time: Number(w.time ?? 0),
      attribute: Number(w.attribute ?? 0),
    };

    const sum = updated.visual + updated.textual + updated.location + updated.time + updated.attribute;
    if (Math.abs(sum - 1) > 0.02) {
      return NextResponse.json(
        {
          success: false,
          message: `Weights must sum to 1.00 (received ${sum.toFixed(2)}).`,
        },
        { status: 400 }
      );
    }

    const store = getStore();
    store.currentWeights = updated;

    return NextResponse.json({
      success: true,
      message: "Multimodal AI weights updated successfully.",
      activeWeights: store.currentWeights,
    });
  } catch {
    return NextResponse.json(
      { success: false, message: "Failed to tune AI weights." },
      { status: 500 }
    );
  }
}
