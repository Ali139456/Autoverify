import { NextRequest, NextResponse } from "next/server";
import { sendContactFormEmail } from "@/lib/email";
import { parseMobilePinkSlipWebhookBody } from "@/lib/mobile-pink-slip/parse-webhook-body";
import {
  guardRateLimit,
  isProductionRuntime,
  readBoundedJson,
  rejectOversizedBody,
  secretsEqual,
  secureJson,
} from "@/lib/security";

function webhookSecret(): string | null {
  return process.env.MOBILE_PINK_SLIP_WEBHOOK_SECRET?.trim() ?? null;
}

function providedSecret(req: NextRequest): string | null {
  const authHeader = req.headers.get("authorization")?.trim();
  if (authHeader?.toLowerCase().startsWith("bearer ")) {
    return authHeader.slice(7).trim();
  }
  return (
    req.headers.get("x-mobile-pink-slip-secret")?.trim() ??
    req.headers.get("x-webhook-secret")?.trim() ??
    null
  );
}

export async function GET() {
  if (isProductionRuntime()) {
    return secureJson({ error: "Not found." }, { status: 404 });
  }
  return NextResponse.json({
    ok: true,
    message:
      "POST JSON from Mobile Pink Slip (Elementor webhook) with MOBILE_PINK_SLIP_WEBHOOK_SECRET.",
  });
}

export async function POST(req: NextRequest) {
  const rateLimited = guardRateLimit(
    req,
    "webhook-mobile-pink-slip",
    60,
    60 * 60 * 1000,
  );
  if (rateLimited) return rateLimited;

  const oversized = rejectOversizedBody(req, 64_000);
  if (oversized) return oversized;

  const secret = webhookSecret();
  if (isProductionRuntime() && !secret) {
    return secureJson({ error: "Webhook not configured." }, { status: 503 });
  }
  if (secret) {
    const provided = providedSecret(req);
    if (!provided || !secretsEqual(provided, secret)) {
      return secureJson({ error: "Unauthorized." }, { status: 401 });
    }
  }

  let body: unknown;
  try {
    body = await readBoundedJson(req, 64_000);
  } catch (err) {
    if (err instanceof Error && err.message === "PAYLOAD_TOO_LARGE") {
      return secureJson({ error: "Request too large." }, { status: 413 });
    }
    return secureJson({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = parseMobilePinkSlipWebhookBody(body);
  if (!parsed.ok) {
    return secureJson({ error: parsed.error }, { status: 400 });
  }

  try {
    await sendContactFormEmail(parsed);
  } catch (err) {
    console.error("[webhooks/mobile-pink-slip] email failed:", err);
    return secureJson(
      { error: "Could not send notification email." },
      { status: 502 },
    );
  }

  return secureJson({ ok: true });
}