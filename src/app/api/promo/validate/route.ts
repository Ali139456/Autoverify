import { NextRequest, NextResponse } from "next/server";
import { lookupPromoCode } from "@/lib/promo-codes";
import { clampText, guardBrowserPost, readBoundedJson } from "@/lib/security";

/** Validates a discount code server-side so the code list never ships to the browser. */
export async function POST(req: NextRequest) {
  const blocked = guardBrowserPost(req, "promo-validate", 20, 60 * 60 * 1000);
  if (blocked) return blocked;

  try {
    const body = (await readBoundedJson(req)) as Record<string, unknown>;
    const promo = lookupPromoCode(clampText(body.code, 32));
    if (!promo) {
      return NextResponse.json({ error: "That code is not valid." }, { status: 404 });
    }
    return NextResponse.json({
      code: promo.code,
      percentOff: promo.percentOff,
      label: promo.label,
    });
  } catch {
    return NextResponse.json({ error: "Could not check that code." }, { status: 400 });
  }
}
