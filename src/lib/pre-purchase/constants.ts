/** Customer booking email eyebrow, title, and Stripe line item branding. */
export const PPI_CUSTOMER_BOOKING_HEADING =
  "Auto Verifi - Pre purchase inspection";

/** Customer confirmation email heading (web report header + Resend title). */
export const PPI_BOOKING_RECEIVED_TITLE =
  "Pre Purchase Inspection Booking received";

/** Quote-first booking request — success page and confirmation email. */
export const PPI_REQUEST_FOLLOW_UP_MESSAGE =
  "Our team will be in touch within 24hrs to confirm a booking date and time for the inspection.";

export function ppiCustomerFirstName(contactName: string): string {
  const trimmed = contactName.trim();
  if (!trimmed) return "there";
  return trimmed.split(/\s+/)[0] ?? trimmed;
}