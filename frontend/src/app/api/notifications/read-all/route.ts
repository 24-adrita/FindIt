import { NextRequest, NextResponse } from "next/server";
import { getStore, verifyAuthToken } from "@/lib/serverStore";

export async function PATCH(req: NextRequest) {
  const auth = verifyAuthToken(req.headers.get("authorization"));
  if (!auth) {
    return NextResponse.json({ success: false, message: "Unauthorized." }, { status: 401 });
  }

  const store = getStore();
  let modifiedCount = 0;
  const now = new Date().toISOString();

  for (const notif of store.notifications) {
    if (notif.userId === auth.user._id && !notif.isRead) {
      notif.isRead = true;
      notif.updatedAt = now;
      modifiedCount += 1;
    }
  }

  return NextResponse.json({
    success: true,
    message: "All notifications marked as read.",
    modifiedCount,
    unreadCount: 0,
  });
}
