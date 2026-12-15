import { NextResponse } from "next/server";
import { getStore } from "@/lib/serverStore";

export async function GET() {
  const store = getStore();
  return NextResponse.json({
    success: true,
    backendCache: {
      shortTermMatchCacheSize: store.matchCacheHits + store.matchCacheMisses,
      ttlSeconds: 30,
      type: "In-Memory Store Cache",
    },
    aiServiceCache: {
      status: "online",
      imageCacheEntries: store.items.filter((i) => i.imageUrls.length > 0).length,
      textCacheEntries: store.items.length,
    },
    models: {
      visual: "Integrated Visual-Color Heuristic + OpenCLIP Schema",
      textual: "Multimodal Token & Attribute Similarity",
    },
    fallbacks: {
      textOnly: "Active",
      inMemoryStore: "Active",
      heuristicSecurity: "Active",
    },
  });
}
