import { clampText, isReasonableEmail } from "@/lib/security";

type ParseResult =
  | {
      ok: true;
      name: string;
      email: string;
      phone?: string;
      subject: string;
      message: string;
    }
  | { ok: false; error: string };

const FIELD_ALIASES: Record<string, string[]> = {
  name: ["name", "full_name", "fullname", "customer_name", "your_name", "contact_name"],
  email: ["email", "e_mail", "e-mail", "your_email", "customer_email"],
  phone: ["phone", "mobile", "telephone", "contact_number", "phone_number", "tel"],
  address: ["address", "street", "street_address", "suburb", "location", "postcode"],
  vehicle: [
    "vehicle",
    "car",
    "trailer",
    "camper",
    "registration",
    "rego",
    "make",
    "model",
    "vehicle_details",
  ],
  preferredDate: ["preferred_date", "date", "booking_date", "appointment_date"],
  kind: ["kind", "type", "form_type", "event", "submission_type"],
  message: ["message", "comments", "comment", "details", "inquiry", "enquiry", "notes"],
};

function normalizeKey(key: string): string {
  return key
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_")
    .replace(/[^\w]/g, "");
}

function flattenPayload(value: unknown, depth = 0): Record<string, string> {
  const out: Record<string, string> = {};
  if (depth > 4 || value == null) return out;

  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return { value: String(value) };
  }

  if (Array.isArray(value)) {
    value.forEach((item, i) => {
      const nested = flattenPayload(item, depth + 1);
      for (const [k, v] of Object.entries(nested)) {
        out[`item_${i}_${k}`] = v;
      }
    });
    return out;
  }

  if (typeof value !== "object") return out;

  for (const [rawKey, child] of Object.entries(value as Record<string, unknown>)) {
    const key = normalizeKey(rawKey);
    if (child == null) continue;
    if (typeof child === "string" || typeof child === "number" || typeof child === "boolean") {
      out[key] = String(child).trim();
      continue;
    }
    const nested = flattenPayload(child, depth + 1);
    for (const [nk, nv] of Object.entries(nested)) {
      out[`${key}_${nk}`] = nv;
    }
  }
  return out;
}

function pickField(flat: Record<string, string>, aliases: string[]): string | undefined {
  for (const alias of aliases) {
    const direct = flat[alias];
    if (direct?.trim()) return direct.trim();
  }
  for (const [key, value] of Object.entries(flat)) {
    if (!value.trim()) continue;
    for (const alias of aliases) {
      if (key === alias || key.endsWith(`_${alias}`) || key.includes(alias)) {
        return value.trim();
      }
    }
  }
  return undefined;
}

function buildExtrasMessage(
  flat: Record<string, string>,
  usedKeys: Set<string>,
): string {
  const lines: string[] = [];
  for (const [key, value] of Object.entries(flat)) {
    if (!value.trim()) continue;
    if (usedKeys.has(key)) continue;
    if (key === "value" || key.startsWith("form_") || key === "form_id") continue;
    lines.push(`${key.replace(/_/g, " ")}: ${value}`);
  }
  return lines.join("\n");
}

/** Maps Elementor / WP form webhook JSON into a contact-notification payload. */
export function parseMobilePinkSlipWebhookBody(body: unknown): ParseResult {
  const flat = flattenPayload(body);
  const name = pickField(flat, FIELD_ALIASES.name);
  const emailRaw = pickField(flat, FIELD_ALIASES.email);
  const phone = pickField(flat, FIELD_ALIASES.phone);
  const address = pickField(flat, FIELD_ALIASES.address);
  const vehicle = pickField(flat, FIELD_ALIASES.vehicle);
  const preferredDate = pickField(flat, FIELD_ALIASES.preferredDate);
  const kindRaw = pickField(flat, FIELD_ALIASES.kind)?.toLowerCase();
  const explicitMessage = pickField(flat, FIELD_ALIASES.message);

  const email =
    emailRaw && isReasonableEmail(emailRaw)
      ? clampText(emailRaw, 254)
      : "no-reply@mobilepinkslip.com.au";

  if (!name && !phone && !explicitMessage && Object.keys(flat).length < 2) {
    return { ok: false, error: "Payload must include customer details." };
  }

  const used = new Set<string>();
  const parts: string[] = ["Source: mobilepinkslip.com.au (webhook)"];
  if (address) parts.push(`Address: ${address}`);
  if (vehicle) parts.push(`Vehicle: ${vehicle}`);
  if (preferredDate) parts.push(`Preferred date: ${preferredDate}`);
  if (explicitMessage) parts.push("", explicitMessage);

  const extras = buildExtrasMessage(flat, used);
  if (extras) parts.push("", extras);

  const isBooking =
    kindRaw?.includes("book") ||
    kindRaw?.includes("payment") ||
    kindRaw?.includes("paid");
  const subject = isBooking
    ? "Mobile Pink Slip — new booking"
    : "Mobile Pink Slip — inquiry";

  return {
    ok: true,
    name: clampText(name || phone || "Mobile Pink Slip customer", 120),
    email,
    phone: phone ? clampText(phone, 40) : undefined,
    subject,
    message: clampText(parts.join("\n"), 12_000),
  };
}