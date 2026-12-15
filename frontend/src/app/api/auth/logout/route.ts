import { NextRequest, NextResponse } from "next/server";
import { getStore, verifyAuthToken } from "@/lib/serverStore";

export async function POST(req: NextRequest) {
  const auth = verifyAuthToken(req.headers.get("authorization"));
  if (!auth) {
    return NextResponse.json({ success: false, message: "Unauthorized." }, { status: 401 });
  }

  const store = getStore();
  store.tokenBlacklist.add(auth.token);

  return NextResponse.json({
    success: true,
    message: "Logged out successfully. Token has been invalidated.",
  });
}
