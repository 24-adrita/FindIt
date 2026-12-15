import { NextRequest, NextResponse } from "next/server";
import { batchEmbedStoredItems, getStore } from "@/lib/serverStore";

const MAX_BATCH_SIZE = 50;

export async function POST(req: NextRequest) {
  try {
    let itemIds: string[] | undefined;
    try {
      const body = (await req.json()) as { itemIds?: unknown };
      if (Array.isArray(body?.itemIds)) {
        itemIds = body.itemIds.filter((id): id is string => typeof id === "string" && id.trim().length > 0);
      }
    } catch {
      // Allow empty POST body to batch-embed active store items
    }

    if (itemIds && itemIds.length > MAX_BATCH_SIZE) {
      return NextResponse.json(
        {
          success: false,
          message: `Batch limit exceeded: maximum ${MAX_BATCH_SIZE} items per batch-embed call.`,
        },
        { status: 400 }
      );
    }

    const result = batchEmbedStoredItems(itemIds);
    const store = getStore();

    return NextResponse.json({
      success: true,
      maxBatchSize: MAX_BATCH_SIZE,
      processedCount: result.processedCount,
      newlyComputed: result.newlyComputed,
      cacheHits: result.cacheHits,
      elapsedMs: result.elapsedMs,
      totalCachedItems: store.items.filter((i) => Boolean(i.cachedEmbedding)).length,
      totalItems: store.items.length,
      items: result.items,
    });
  } catch {
    return NextResponse.json(
      { success: false, message: "Failed to execute batch embedding pipeline." },
      { status: 500 }
    );
  }
}
