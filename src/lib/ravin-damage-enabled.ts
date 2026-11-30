import { isLiveCustomerDeployment } from "@/lib/security";

/**
 * Insights+ Ravin damage ingest + webhooks.
 * Live (Vercel production): default off — photos and labels only for customers.
 * Preview / local: default on for Ravin full-inspection testing.
 * LAV digital capture never uses this flag.
 * Override: `AUTOVERIFI_RAVIN_DAMAGE_ENABLED=true|false`.
 */
export function isRavinDamageAnalysisEnabled(): boolean {
  const raw = process.env.AUTOVERIFI_RAVIN_DAMAGE_ENABLED?.trim().toLowerCase();
  if (raw === "true") return true;
  if (raw === "false") return false;
  return !isLiveCustomerDeployment();
}