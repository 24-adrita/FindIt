import { NextRequest, NextResponse } from "next/server";
import { getStore, isValidObjectId, sanitizePublicItem } from "@/lib/serverStore";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!isValidObjectId(id)) {
    return NextResponse.json(
      {
        success: false,
        message: `Invalid item ID format: "${id}". Must be a 24-character hexadecimal string.`,
      },
      { status: 400 }
    );
  }

  const store = getStore();
  const item = store.items.find((i) => i._id === id);
  if (!item) {
    return NextResponse.json(
      { success: false, message: `Item report with ID "${id}" was not found.` },
      { status: 404 }
    );
  }

  return NextResponse.json({
    success: true,
    data: sanitizePublicItem(item),
  });
}
