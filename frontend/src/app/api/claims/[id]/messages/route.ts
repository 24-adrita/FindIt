import { NextRequest, NextResponse } from "next/server";
import { generateObjectId, getStore, verifyAuthToken } from "@/lib/serverStore";

function canAccessClaimChannel(
  claimId: string,
  userId: string,
  userRole: string
): { allowed: boolean; claimFound: boolean; isAdmin: boolean; isFinder: boolean; itemId: string } {
  const store = getStore();
  const claim = store.claims.find((c) => c._id === claimId);
  if (!claim) {
    return { allowed: false, claimFound: false, isAdmin: false, isFinder: false, itemId: "" };
  }

  const item = store.items.find((i) => i._id === claim.itemId);
  const isAdmin = userRole === "admin";
  const isClaimant = claim.claimantId === userId;
  const isFinder = Boolean(item && item.submitterId === userId);

  return {
    allowed: isAdmin || isClaimant || isFinder,
    claimFound: true,
    isAdmin,
    isFinder,
    itemId: claim.itemId,
  };
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = verifyAuthToken(req.headers.get("authorization"));
  if (!auth) {
    return NextResponse.json({ success: false, message: "Unauthorized." }, { status: 401 });
  }

  const { id } = await context.params;
  const access = canAccessClaimChannel(id, auth.user._id, auth.user.role);
  if (!access.claimFound) {
    return NextResponse.json({ success: false, message: "Claim not found." }, { status: 404 });
  }
  if (!access.allowed) {
    return NextResponse.json(
      { success: false, message: "Unauthorized to access this private handover channel." },
      { status: 403 }
    );
  }

  const store = getStore();
  const messages = store.chatMessages
    .filter((m) => m.claimId === id)
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
    .map(({ senderId: _removed, ...rest }) => {
      void _removed;
      return rest;
    });

  return NextResponse.json({ success: true, data: messages });
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = verifyAuthToken(req.headers.get("authorization"));
  if (!auth) {
    return NextResponse.json({ success: false, message: "Unauthorized." }, { status: 401 });
  }

  const { id } = await context.params;
  const access = canAccessClaimChannel(id, auth.user._id, auth.user.role);
  if (!access.claimFound) {
    return NextResponse.json({ success: false, message: "Claim not found." }, { status: 404 });
  }
  if (!access.allowed) {
    return NextResponse.json(
      { success: false, message: "Unauthorized to participate in this handover channel." },
      { status: 403 }
    );
  }

  try {
    const body = (await req.json()) as { message?: string };
    const message = (body.message || "").trim();
    if (!message) {
      return NextResponse.json(
        { success: false, message: "Message content cannot be empty." },
        { status: 400 }
      );
    }

    let senderRole: "claimant" | "finder" | "admin" = "claimant";
    let senderAlias = `Claimant #${id.slice(-4).toUpperCase()}`;

    if (access.isAdmin) {
      senderRole = "admin";
      senderAlias = "Sylhet City Admin Desk";
    } else if (access.isFinder) {
      senderRole = "finder";
      senderAlias = "Finder (Sylhet Citizen)";
    }

    const newMsg = {
      _id: generateObjectId(),
      claimId: id,
      itemId: access.itemId,
      senderId: auth.user._id,
      senderRole,
      senderAlias,
      message,
      createdAt: new Date().toISOString(),
    };

    const store = getStore();
    store.chatMessages.push(newMsg);

    const { senderId: _removed, ...safeMsg } = newMsg;
    void _removed;

    return NextResponse.json({ success: true, data: safeMsg }, { status: 201 });
  } catch {
    return NextResponse.json(
      { success: false, message: "Failed to send message." },
      { status: 500 }
    );
  }
}
