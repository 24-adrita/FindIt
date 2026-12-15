import { NextResponse } from "next/server";
import { loadBenchmarkSummary } from "@/lib/serverStore";

export async function GET() {
  try {
    return NextResponse.json(loadBenchmarkSummary(), { status: 200 });
  } catch {
    return NextResponse.json(
      { success: false, message: "Failed to load benchmark evaluation summary." },
      { status: 500 }
    );
  }
}
