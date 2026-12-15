import fs from "fs";
import path from "path";
import { NextRequest, NextResponse } from "next/server";

const SAFE_IMAGE_RE = /^(\d{3})\.jpg$/;

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ file: string }> }
) {
  const { file } = await context.params;
  if (!SAFE_IMAGE_RE.test(file)) {
    return NextResponse.json(
      { success: false, message: "Invalid Open Images filename." },
      { status: 400 }
    );
  }

  const candidates = [
    path.resolve(process.cwd(), "..", "research", "dataset", "images", file),
    path.resolve(process.cwd(), "research", "dataset", "images", file),
  ];

  const foundPath = candidates.find((p) => fs.existsSync(p));
  if (!foundPath) {
    return NextResponse.json(
      { success: false, message: "Open Images asset not found." },
      { status: 404 }
    );
  }

  const buffer = fs.readFileSync(foundPath);
  return new NextResponse(buffer, {
    status: 200,
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": "public, max-age=86400, immutable",
    },
  });
}
