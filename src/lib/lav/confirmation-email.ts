import { getContactInboxEmail } from "@/lib/site-contact";
import { getBaseUrl } from "@/lib/stripe";
import {
  buildLavBookingConfirmationEmailHtml,
  lavBookingConfirmationEmailHeading,
} from "./confirmation-email-template";
import type { LavBookingPayload, LavCaptureLink } from "./types";

export async function sendLavBookingConfirmationEmail(input: {
  payload: LavBookingPayload;
  captureLinks: LavCaptureLink[];
  assetReportIds: string[];
  invoiceAccount: boolean;
  digital: boolean;
  smsWarnings?: string[];
}): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("LAV confirmation email is not configured (RESEND_API_KEY).");
  }

  const from =
    process.env.RESEND_FROM?.trim() ??
    "Auto Verifi <noreply@autoverifi.com.au>";
  const baseUrl = getBaseUrl();
  const { payload, captureLinks, invoiceAccount, digital, smsWarnings } = input;

  const recipients = new Set<string>();
  recipients.add(payload.contactEmail.trim().toLowerCase());
  if (payload.vendorEmail?.trim()) {
    recipients.add(payload.vendorEmail.trim().toLowerCase());
  }
  payload.ccEmails
    .split(/[,;]/)
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
    .forEach((e) => recipients.add(e));

  const inbox = getContactInboxEmail();
  if (inbox) recipients.add(inbox.toLowerCase());

  const html = buildLavBookingConfirmationEmailHtml({
    payload,
    captureLinks,
    invoiceAccount,
    digital,
    baseUrl,
    smsWarnings: smsWarnings ?? [],
  });

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [...recipients],
      reply_to: payload.contactEmail.trim(),
      subject: lavBookingConfirmationEmailHeading(payload.bookingRef),
      html,
    }),
  });

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(
      `Resend LAV confirmation failed (${response.status}): ${body.slice(0, 200)}`,
    );
  }
}