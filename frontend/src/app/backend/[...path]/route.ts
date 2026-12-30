import { NextRequest, NextResponse } from "next/server";

const DEFAULT_BACKEND_URL = "https://findit-tcw2.onrender.com";
const AUTH_COOKIE_NAME = "findit_auth_token";
const COOKIE_MAX_AGE_SECONDS = 7 * 24 * 60 * 60;

function getBackendBaseUrl(): string {
  const raw =
    process.env.BACKEND_TARGET_URL ||
    process.env.BACKEND_URL ||
    DEFAULT_BACKEND_URL;
  return raw.replace(/\/+$/, "");
}

async function proxyRequest(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
): Promise<NextResponse> {
  const { path } = await context.params;
  const targetPath = path.map((segment) => encodeURIComponent(segment)).join("/");
  const search = req.nextUrl.search || "";
  const targetUrl = `${getBackendBaseUrl()}/${targetPath}${search}`;
  const isHttps = req.nextUrl.protocol === "https:";
  const cookieToken = req.cookies.get(AUTH_COOKIE_NAME)?.value;

  const forwardHeaders = new Headers();
  const allowedHeaderNames = [
    "accept",
    "authorization",
    "content-type",
    "cookie",
    "x-requested-with",
  ];
  for (const name of allowedHeaderNames) {
    const val = req.headers.get(name);
    if (val) {
      forwardHeaders.set(name, val);
    }
  }

  // Fallback to HttpOnly cookie so server-verified cookie sessions authorize upstream calls
  if (!forwardHeaders.get("authorization") && cookieToken) {
    forwardHeaders.set("authorization", `Bearer ${cookieToken}`);
  }

  const hasBody = !["GET", "HEAD"].includes(req.method.toUpperCase());
  const bodyBuffer = hasBody ? await req.arrayBuffer() : undefined;

  const isAuthLoginLike =
    req.method.toUpperCase() === "POST" &&
    (targetPath === "api/auth/login" ||
      targetPath === "api/auth/register" ||
      targetPath === "api/auth/google");
  const isAuthLogout =
    req.method.toUpperCase() === "POST" && targetPath === "api/auth/logout";
  const isAuthMe =
    req.method.toUpperCase() === "GET" && targetPath === "api/auth/me";

  try {
    const upstream = await fetch(targetUrl, {
      method: req.method,
      headers: forwardHeaders,
      body: bodyBuffer && bodyBuffer.byteLength > 0 ? bodyBuffer : undefined,
      cache: "no-store",
    });

    const responseHeaders = new Headers();
    const copyHeaderNames = ["content-type", "cache-control", "content-disposition"];
    for (const name of copyHeaderNames) {
      const val = upstream.headers.get(name);
      if (val) {
        responseHeaders.set(name, val);
      }
    }

    const upstreamBytes = await upstream.arrayBuffer();
    const finalStatus = isAuthLogout && upstream.status === 401 ? 200 : upstream.status;
    let responseBody: ArrayBuffer | string = upstreamBytes;

    if (isAuthLogout && upstream.status === 401) {
      responseHeaders.set("content-type", "application/json");
      responseBody = JSON.stringify({
        success: true,
        message: "Logged out and session cookie cleared.",
      });
    }

    const nextRes = new NextResponse(responseBody, {
      status: finalStatus,
      statusText: finalStatus === 200 ? "OK" : upstream.statusText,
      headers: responseHeaders,
    });

    if (isAuthLoginLike && upstream.ok) {
      try {
        const text = new TextDecoder().decode(upstreamBytes);
        const parsed = JSON.parse(text) as { success?: boolean; token?: string };
        if (parsed?.success && parsed?.token) {
          nextRes.cookies.set(AUTH_COOKIE_NAME, parsed.token, {
            httpOnly: true,
            sameSite: "lax",
            secure: isHttps,
            path: "/",
            maxAge: COOKIE_MAX_AGE_SECONDS,
          });
        }
      } catch {
        // Ignore JSON parse fallback
      }
    } else if (isAuthLogout || (isAuthMe && (upstream.status === 401 || upstream.status === 403))) {
      nextRes.cookies.set(AUTH_COOKIE_NAME, "", {
        httpOnly: true,
        sameSite: "lax",
        secure: isHttps,
        path: "/",
        maxAge: 0,
      });
    }

    return nextRes;
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unable to reach upstream backend service.";
    const errorRes = NextResponse.json({ success: false, message }, { status: 502 });
    if (isAuthLogout) {
      errorRes.cookies.set(AUTH_COOKIE_NAME, "", {
        httpOnly: true,
        sameSite: "lax",
        secure: isHttps,
        path: "/",
        maxAge: 0,
      });
    }
    return errorRes;
  }
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  return proxyRequest(req, context);
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  return proxyRequest(req, context);
}

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  return proxyRequest(req, context);
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  return proxyRequest(req, context);
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  return proxyRequest(req, context);
}
