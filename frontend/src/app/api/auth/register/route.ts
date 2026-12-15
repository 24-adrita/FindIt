import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { generateObjectId, getStore, signAuthToken, toPublicUser } from "@/lib/serverStore";

function hashNewPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      name?: string;
      email?: string;
      password?: string;
      studentId?: string;
      phone?: string;
      role?: string;
    };

    const name = (body.name || "").trim();
    const normalizedEmail = (body.email || "").trim().toLowerCase();
    const password = body.password || "";

    if (!name) {
      return NextResponse.json({ success: false, message: "Full name is required." }, { status: 400 });
    }
    if (!normalizedEmail) {
      return NextResponse.json({ success: false, message: "Email address is required." }, { status: 400 });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return NextResponse.json(
        { success: false, message: "Please provide a valid email address." },
        { status: 400 }
      );
    }
    if (!password || password.length < 6) {
      return NextResponse.json(
        { success: false, message: "Password must be at least 6 characters long." },
        { status: 400 }
      );
    }
    if (body.role && body.role.toLowerCase() === "admin") {
      return NextResponse.json(
        {
          success: false,
          message: "Forbidden: Administrator accounts cannot be created via public registration.",
        },
        { status: 403 }
      );
    }

    const store = getStore();
    if (store.users.some((u) => u.email === normalizedEmail)) {
      return NextResponse.json(
        {
          success: false,
          message: "An account with this email address already exists. Please log in.",
        },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();
    const newUser = {
      _id: generateObjectId(),
      name,
      email: normalizedEmail,
      passwordHash: hashNewPassword(password),
      studentId: (body.studentId || "").trim(),
      phone: (body.phone || "").trim(),
      role: "student" as const,
      createdAt: now,
      updatedAt: now,
    };

    store.users.push(newUser);
    const token = signAuthToken(newUser);

    return NextResponse.json(
      {
        success: true,
        message: "Account registered successfully.",
        token,
        user: toPublicUser(newUser),
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { success: false, message: "Internal server error during registration." },
      { status: 500 }
    );
  }
}
