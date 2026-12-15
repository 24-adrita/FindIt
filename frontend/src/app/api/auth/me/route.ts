import { NextRequest, NextResponse } from "next/server";
import { toPublicUser, verifyAuthToken } from "@/lib/serverStore";

export async function GET(req: NextRequest) {
  const auth = verifyAuthToken(req.headers.get("authorization"));
  if (!auth) {
    return NextResponse.json({ success: false, message: "Unauthorized." }, { status: 401 });
  }

  return NextResponse.json({
    success: true,
    user: toPublicUser(auth.user),
  });
}
