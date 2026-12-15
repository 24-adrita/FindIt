import { NextRequest, NextResponse } from "next/server";
import { getStore, populateClaimForUser, verifyAuthToken } from "@/lib/serverStore";

export async function GET(req: NextRequest) {
  const auth = verifyAuthToken(req.headers.get("authorization"));
  if (!auth) {
    return NextResponse.json({ success: false, message: "Unauthorized." }, { status: 401 });
  }

  const store = getStore();
  const myClaims = store.claims
    .filter((c) => c.claimantId === auth.user._id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .map(populateClaimForUser);

  return NextResponse.json({
    success: true,
    count: myClaims.length,
    data: myClaims,
  });
}
