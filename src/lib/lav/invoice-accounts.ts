/**
 * Approved invoice-billing customers for lender asset verification.
 *
 * LAV_INVOICE_ACCOUNTS: comma-separated entries, each either a full email
 * (`ops@lender.com.au`) or a whole domain (`@lender.com.au`). Merged with
 * {@link BUILTIN_LAV_INVOICE_ACCOUNTS} for Activator / internal QA (code AVINV).
 */
const BUILTIN_LAV_INVOICE_ACCOUNTS = [
  "denise@activator.com.au",
  "@activator.com.au",
];

export function isApprovedLavInvoiceAccount(email: string): boolean {
  const normalized = email.trim().toLowerCase();
  const at = normalized.lastIndexOf("@");
  if (at <= 0) return false;
  const domain = normalized.slice(at);

  const entries = [
    ...BUILTIN_LAV_INVOICE_ACCOUNTS,
    ...(process.env.LAV_INVOICE_ACCOUNTS ?? "")
      .split(",")
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean),
  ];

  return entries.some((entry) =>
    entry.startsWith("@") ? entry === domain : entry === normalized,
  );
}
