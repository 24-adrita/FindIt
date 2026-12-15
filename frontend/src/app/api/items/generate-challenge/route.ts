import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      title?: string;
      description?: string;
      category?: string;
      brand?: string;
      uniqueMarks?: string;
    };

    const cat = (body.category || "").toLowerCase();
    const suggestions: string[] = [];

    if (cat.includes("electronic") || cat.includes("phone") || cat.includes("laptop")) {
      suggestions.push("What specific wallpaper or lockscreen photo is set on the device?");
      suggestions.push("Is there any specific scratch, sticker, or cover type on the back?");
      suggestions.push("What is the exact storage capacity or model/serial number identifier?");
    } else if (cat.includes("bag") || cat.includes("wallet")) {
      suggestions.push("What specific card, photo, or ID is inside the hidden inner sleeve?");
      suggestions.push("What is the exact coin denomination or approximate cash note amount?");
      suggestions.push("Are there any keys, transit tokens, or receipts inside the zipper compartment?");
    } else if (cat.includes("key")) {
      suggestions.push("How many total keys are on the ring and what specific keychain/charm is attached?");
      suggestions.push("Is there any engraved number, vehicle brand logo, or distinct color band?");
      suggestions.push("Is there a USB drive, bottle opener, or tag attached to the bunch?");
    } else if (cat.includes("book") || cat.includes("note") || cat.includes("id_card")) {
      suggestions.push("What name, handwritten notes, or identification number is on the first or back page?");
      suggestions.push("Is there any specific bookmark, highlighter color, or folded section?");
      suggestions.push("What specific department, semester, or subject is referenced inside?");
    } else {
      suggestions.push("What specific hidden marking, initial, or scratch is on the item?");
      suggestions.push("What specific contents, brand tag, or accessory is attached to it?");
      suggestions.push("Can you specify the exact brand, purchase origin, or serial details?");
    }

    return NextResponse.json({
      success: true,
      source: "FindIt Security Engine (Heuristic AI)",
      challenges: suggestions,
    });
  } catch {
    return NextResponse.json(
      { success: false, message: "Failed to generate verification challenge questions." },
      { status: 500 }
    );
  }
}
