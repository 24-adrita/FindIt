import { NextResponse } from "next/server";
import { getStore } from "@/lib/serverStore";

export async function GET() {
  const store = getStore();
  return NextResponse.json(
    {
      status: "ok",
      uptime: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
      service: "FindIt Integrated API",
      database: {
        status: "connected",
        readyState: 1,
        name: "findit-in-memory",
      },
      counts: {
        items: store.items.length,
        users: store.users.length,
        claims: store.claims.length,
      },
      version: "1.0.0",
    },
    { status: 200 }
  );
}
