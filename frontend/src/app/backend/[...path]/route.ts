import { NextRequest, NextResponse } from "next/server";

const DEFAULT_BACKEND_URL = "https://findit-tcw2.onrender.com";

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

  const forwardHeaders = new Headers();
  const allowedHeaderNames = [
    "accept",
    "authorization",
    "content-type",
    "x-requested-with",
  ];
  for (const name of allowedHeaderNames) {
    const val = req.headers.get(name);
    if (val) {
      forwardHeaders.set(name, val);
    }
  }

  const hasBody = !["GET", "HEAD"].includes(req.method.toUpperCase());
  const bodyBuffer = hasBody ? await req.arrayBuffer() : undefined;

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
    return new NextResponse(upstreamBytes, {
      status: upstream.status,
      statusText: upstream.statusText,
      headers: responseHeaders,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unable to reach upstream backend service.";
    return NextResponse.json(
      { success: false, message },
      { status: 502 }
    );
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
