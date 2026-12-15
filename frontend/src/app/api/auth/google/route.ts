import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { generateObjectId, getStore, signAuthToken, toPublicUser } from "@/lib/serverStore";

function hashRandomPassword(): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const raw = crypto.randomBytes(32).toString("hex");
  const derived = crypto.scryptSync(raw, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      idToken?: string;
      credential?: string;
      token?: string;
      accessToken?: string;
      email?: string;
      name?: string;
      studentId?: string;
      phone?: string;
    };

    const rawIdToken = body.idToken || body.credential || body.token;
    const rawAccessToken = body.accessToken;
    const store = getStore();

    // Development demo citizen shortcut
    if (
      ((!rawIdToken && !rawAccessToken) || rawIdToken === "mock-dev-token") &&
      body.email === "citizen.google@sylhet.net"
    ) {
      let devUser = store.users.find((u) => u.email === "citizen.google@sylhet.net");
      if (!devUser) {
        const now = new Date().toISOString();
        devUser = {
          _id: generateObjectId(),
          name: body.name || "Google Verified Citizen (Sylhet)",
          email: "citizen.google@sylhet.net",
          passwordHash: hashRandomPassword(),
          role: "student",
          studentId: "SYLHET-DEMO-001",
          phone: "",
          createdAt: now,
          updatedAt: now,
        };
        store.users.push(devUser);
      }

      return NextResponse.json({
        success: true,
        message: "Signed in with Google (Demo Mode).",
        token: signAuthToken(devUser),
        user: toPublicUser(devUser),
      });
    }

    if (!rawIdToken && !rawAccessToken) {
      return NextResponse.json(
        {
          success: false,
          message: "Google ID token or access token is required. Please provide a valid Google credential.",
        },
        { status: 400 }
      );
    }

    let verifiedEmail = "";
    let verifiedName = "Google User";

    if (rawIdToken) {
      const verifyRes = await fetch(
        `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(rawIdToken.trim())}`
      );
      if (!verifyRes.ok) {
        return NextResponse.json(
          { success: false, message: "Google ID token verification failed." },
          { status: 401 }
        );
      }
      const payload = (await verifyRes.json()) as {
        email?: string;
        email_verified?: string | boolean;
        name?: string;
      };
      if (!payload.email || (payload.email_verified !== true && payload.email_verified !== "true")) {
        return NextResponse.json(
          { success: false, message: "Google email address is not verified." },
          { status: 401 }
        );
      }
      verifiedEmail = payload.email.trim().toLowerCase();
      verifiedName = (payload.name || verifiedEmail.split("@")[0]).trim();
    } else if (rawAccessToken) {
      const userInfoRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
        headers: { Authorization: `Bearer ${rawAccessToken.trim()}` },
      });
      if (!userInfoRes.ok) {
        return NextResponse.json(
          { success: false, message: "Google access token verification failed." },
          { status: 401 }
        );
      }
      const payload = (await userInfoRes.json()) as {
        email?: string;
        email_verified?: boolean;
        name?: string;
      };
      if (!payload.email || !payload.email_verified) {
        return NextResponse.json(
          { success: false, message: "Google email address is not verified." },
          { status: 401 }
        );
      }
      verifiedEmail = payload.email.trim().toLowerCase();
      verifiedName = (payload.name || body.name || verifiedEmail.split("@")[0]).trim();
    }

    let user = store.users.find((u) => u.email === verifiedEmail);
    if (user) {
      if (user.role === "admin") {
        return NextResponse.json(
          {
            success: false,
            message:
              "Forbidden: Administrator accounts cannot be accessed via Google Sign-In. Please use standard password authentication.",
          },
          { status: 403 }
        );
      }
    } else {
      const now = new Date().toISOString();
      user = {
        _id: generateObjectId(),
        name: verifiedName,
        email: verifiedEmail,
        passwordHash: hashRandomPassword(),
        studentId: (body.studentId || "").trim(),
        phone: (body.phone || "").trim(),
        role: "student",
        createdAt: now,
        updatedAt: now,
      };
      store.users.push(user);
    }

    return NextResponse.json({
      success: true,
      message: "Google authentication successful.",
      token: signAuthToken(user),
      user: toPublicUser(user),
    });
  } catch {
    return NextResponse.json(
      { success: false, message: "Internal server error during Google authentication." },
      { status: 500 }
    );
  }
}
