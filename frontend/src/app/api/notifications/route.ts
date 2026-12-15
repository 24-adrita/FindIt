import { NextRequest, NextResponse } from "next/server";
import { getStore, populateNotification, verifyAuthToken } from "@/lib/serverStore";

export async function GET(req: NextRequest) {
  const auth = verifyAuthToken(req.headers.get("authorization"));
  if (!auth) {
    return NextResponse.json({ success: false, message: "Unauthorized." }, { status: 401 });
  }

  const { searchParams } = req.nextUrl;
  const unreadOnly = searchParams.get("unreadOnly") === "true";
  const pageNum = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(searchParams.get("limit") || "20", 10) || 20));
  const skip = (pageNum - 1) * limitNum;

  const store = getStore();
  const userNotifs = store.notifications
    .filter((n) => n.userId === auth.user._id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const unreadCount = userNotifs.filter((n) => !n.isRead).length;
  const filtered = unreadOnly ? userNotifs.filter((n) => !n.isRead) : userNotifs;
  const paged = filtered.slice(skip, skip + limitNum).map(populateNotification);

  return NextResponse.json({
    success: true,
    total: filtered.length,
    unreadCount,
    page: pageNum,
    limit: limitNum,
    data: paged,
  });
}
