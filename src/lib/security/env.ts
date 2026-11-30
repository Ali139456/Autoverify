/** True when running a production Node build (e.g. Vercel production). */
export function isProductionRuntime(): boolean {
  return process.env.NODE_ENV === "production";
}

/** Public live site (www) — not Vercel Preview or local dev. */
export function isLiveCustomerDeployment(): boolean {
  const vercel = process.env.VERCEL_ENV?.trim().toLowerCase();
  if (vercel === "production") return true;
  if (vercel === "preview" || vercel === "development") return false;
  if (process.env.NODE_ENV !== "production") return false;
  return true;
}
