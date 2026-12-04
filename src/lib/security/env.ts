/** True when running a production Node build (e.g. Vercel production). */
export function isProductionRuntime(): boolean {
  return process.env.NODE_ENV === "production";
}

/** Public live site (www) — not Vercel Preview or local dev. */
export function isLiveCustomerDeployment(): boolean {
  const vercel = process.env.VERCEL_ENV?.trim().toLowerCase();
  if (vercel === "preview" || vercel === "development") return false;
  if (vercel === "production") return true;
  if (process.env.NODE_ENV !== "production") return false;
  const vercelUrl = process.env.VERCEL_URL?.trim().toLowerCase() ?? "";
  if (vercelUrl.endsWith("autoverifi.com.au")) return true;
  return false;
}
