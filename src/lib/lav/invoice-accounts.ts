/**
 * Approved invoice-billing customers for lender asset verification.
 *
 * LAV_INVOICE_ACCOUNTS: comma-separated entries, each either a full email
 * (`ops@lender.com.au`) or a whole domain (`@lender.com.au`). Empty/unset means
 * invoice billing is disabled and every booking must pay by card.
 */
export function isApprovedLavInvoiceAccount(email: string): boolean {
  const normalized = email.trim().toLowerCase();
  const at = normalized.lastIndexOf("@");
  if (at <= 0) return false;
  const domain = normalized.slice(at);

  const entries = (process.env.LAV_INVOICE_ACCOUNTS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  return entries.some((entry) =>
    entry.startsWith("@") ? entry === domain : entry === normalized,
  );
}
