import { NextRequest, NextResponse } from "next/server";
import { getStore, isValidObjectId, verifyAuthToken } from "@/lib/serverStore";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = verifyAuthToken(req.headers.get("authorization"));
  if (!auth) {
    return NextResponse.json({ success: false, message: "Unauthorized." }, { status: 401 });
  }
  if (auth.user.role !== "admin") {
    return NextResponse.json({ success: false, message: "Forbidden: Admin role required." }, { status: 403 });
  }

  const { id } = await context.params;
  if (!isValidObjectId(id)) {
    return NextResponse.json(
      { success: false, message: `Invalid item ID format: "${id}".` },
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
    data: item,
  });
}
