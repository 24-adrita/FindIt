import { NextRequest, NextResponse } from "next/server";
import { getStore, isValidObjectId, populateNotification, verifyAuthToken } from "@/lib/serverStore";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = verifyAuthToken(req.headers.get("authorization"));
  if (!auth) {
    return NextResponse.json({ success: false, message: "Unauthorized." }, { status: 401 });
  }

  const { id } = await context.params;
  if (!isValidObjectId(id)) {
    return NextResponse.json(
      { success: false, message: `Invalid notification ID format: "${id}".` },
      { status: 400 }
    );
  }

  const store = getStore();
  const notif = store.notifications.find((n) => n._id === id);
  if (!notif) {
    return NextResponse.json(
      { success: false, message: `Notification with ID "${id}" was not found.` },
      { status: 404 }
    );
  }

  if (notif.userId !== auth.user._id) {
    return NextResponse.json(
      { success: false, message: "Forbidden: You are not authorized to modify this notification." },
      { status: 403 }
    );
  }

  if (!notif.isRead) {
    notif.isRead = true;
    notif.updatedAt = new Date().toISOString();
  }

  const unreadCount = store.notifications.filter(
    (n) => n.userId === auth.user._id && !n.isRead
  ).length;

  return NextResponse.json({
    success: true,
    message: "Notification marked as read.",
    unreadCount,
    data: populateNotification(notif),
  });
}
