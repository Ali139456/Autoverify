/**
 * SERVER-ONLY promo code registry.
 *
 * Never import this from a "use client" component — the code list would ship in the
 * public JS bundle. Client UI validates codes through POST /api/promo/validate and
 * uses `applyPercentDiscount` from `@/lib/promo-discount` for display only.
 *
 * Codes come from the PROMO_CODES env var: comma-separated `CODE:percentOff` pairs,
 * e.g. `PROMO_CODES="AVCLUB:10,STAFF8K2Q9:100"`. Use long, non-guessable codes for any
 * high-value discount. When unset, only the public AVCLUB 10% code is active.
 */
import { applyPercentDiscount } from "./promo-discount";

export { applyPercentDiscount };

export type PromoCodeDefinition = {
  code: string;
  percentOff: number;
  label: string;
};

const DEFAULT_PROMO_CODES = "AVCLUB:10,AVFREE:100";

export function normalizePromoCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
}

function labelFor(percentOff: number): string {
  return percentOff >= 100 ? "Free" : `${percentOff}% off`;
}

function loadPromoCodes(): PromoCodeDefinition[] {
  const raw = process.env.PROMO_CODES?.trim() || DEFAULT_PROMO_CODES;
  const out: PromoCodeDefinition[] = [];
  for (const entry of raw.split(",")) {
    const [codeRaw, pctRaw] = entry.split(":");
    const code = normalizePromoCode(codeRaw ?? "");
    const percentOff = Math.round(Number(pctRaw));
    if (!code || !Number.isFinite(percentOff) || percentOff <= 0 || percentOff > 100) {
      continue;
    }
    out.push({ code, percentOff, label: labelFor(percentOff) });
  }
  return out;
}

export function lookupPromoCode(raw: string): PromoCodeDefinition | null {
  const normalized = normalizePromoCode(raw);
  if (!normalized) return null;
  return loadPromoCodes().find((entry) => entry.code === normalized) ?? null;
}

export function listKnownPromoCodes(): string[] {
  return loadPromoCodes().map((entry) => entry.code);
}
