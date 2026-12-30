import { NextRequest, NextResponse } from "next/server";

const DEFAULT_BACKEND_URL = "https://findit-tcw2.onrender.com";
const AUTH_COOKIE_NAME = "findit_auth_token";
const COOKIE_SESSION_SENTINEL = "__cookie_session__";

function clearAuthCookie(res: NextResponse, isHttps: boolean): void {
  res.cookies.set(AUTH_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttps,
    path: "/",
    maxAge: 0,
  });
}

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

  const isAuthLoginLike =
    req.method.toUpperCase() === "POST" &&
    (targetPath === "api/auth/login" ||
      targetPath === "api/auth/register" ||
      targetPath === "api/auth/google");
  const isAuthLogout =
    req.method.toUpperCase() === "POST" && targetPath === "api/auth/logout";
  const isAuthMe =
    req.method.toUpperCase() === "GET" && targetPath === "api/auth/me";
  const isUserScopedRoute =
    targetPath.startsWith("api/auth") ||
    targetPath.startsWith("api/claims") ||
    targetPath.startsWith("api/notifications");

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

  const rawAuthHeader = forwardHeaders.get("authorization");
  const headerBearer =
    rawAuthHeader && rawAuthHeader.startsWith("Bearer ")
      ? rawAuthHeader.slice(7).trim()
      : null;

  if (!headerBearer || headerBearer === COOKIE_SESSION_SENTINEL) {
    forwardHeaders.delete("authorization");
  }

  if (isAuthMe && !forwardHeaders.get("authorization") && !cookieToken) {
    const unauthRes = NextResponse.json(
      {
        success: false,
        message: "Authentication required. Please sign in.",
      },
      {
        status: 401,
        headers: {
          "cache-control": "no-store, no-cache, must-revalidate, private",
          pragma: "no-cache",
        },
      }
    );
    clearAuthCookie(unauthRes, isHttps);
    return unauthRes;
  }

  if (isAuthLogout) {
    const logoutToken =
      (headerBearer && headerBearer !== COOKIE_SESSION_SENTINEL ? headerBearer : null) ||
      cookieToken;
    if (logoutToken) {
      forwardHeaders.set("authorization", `Bearer ${logoutToken}`);
    }
  } else if (cookieToken) {
    // Keep same-origin browser requests strictly aligned with the current HttpOnly session cookie
    forwardHeaders.set("authorization", `Bearer ${cookieToken}`);
  }

  const hasBody = !["GET", "HEAD"].includes(req.method.toUpperCase());
  const bodyBuffer = hasBody ? await req.arrayBuffer() : undefined;

  try {
    const upstream = await fetch(targetUrl, {
      method: req.method,
      headers: forwardHeaders,
      body: bodyBuffer && bodyBuffer.byteLength > 0 ? bodyBuffer : undefined,
      cache: "no-store",
      signal: isAuthLogout ? AbortSignal.timeout(6000) : undefined,
    });

    const responseHeaders = new Headers();
    const copyHeaderNames = ["content-type", "cache-control", "content-disposition"];
    for (const name of copyHeaderNames) {
      const val = upstream.headers.get(name);
      if (val) {
        responseHeaders.set(name, val);
      }
    }
    if (isUserScopedRoute) {
      responseHeaders.set("cache-control", "no-store, no-cache, must-revalidate, private");
      responseHeaders.set("pragma", "no-cache");
    }

    const upstreamBytes = await upstream.arrayBuffer();
    const finalStatus = isAuthLogout ? 200 : upstream.status;
    let responseBody: ArrayBuffer | string = upstreamBytes;

    if (isAuthLogout && !upstream.ok) {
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
          });
        }
      } catch {
        // Ignore JSON parse fallback
      }
    } else if (
      isAuthLogout ||
      upstream.status === 401 ||
      (isAuthMe && upstream.status === 403)
    ) {
      clearAuthCookie(nextRes, isHttps);
    }

    return nextRes;
  } catch (err) {
    if (isAuthLogout) {
      const logoutRes = NextResponse.json(
        {
          success: true,
          message: "Logged out and browser session cleared.",
        },
        {
          status: 200,
          headers: {
            "cache-control": "no-store, no-cache, must-revalidate, private",
          },
        }
      );
      clearAuthCookie(logoutRes, isHttps);
      return logoutRes;
    }
    const message =
      err instanceof Error ? err.message : "Unable to reach upstream backend service.";
    return NextResponse.json({ success: false, message }, { status: 502 });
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
