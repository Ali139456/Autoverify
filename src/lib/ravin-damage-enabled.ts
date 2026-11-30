import { isProductionRuntime } from "@/lib/security";

/**
 * When false, Insights+ inspection submit saves photos only (no Ravin S3 / damage AI).
 * Default: off in production until `AUTOVERIFI_RAVIN_DAMAGE_ENABLED=true`.
 */
export function isRavinDamageAnalysisEnabled(): boolean {
  const raw = process.env.AUTOVERIFI_RAVIN_DAMAGE_ENABLED?.trim().toLowerCase();
  if (raw === "true") return true;
  if (raw === "false") return false;
  return !isProductionRuntime();
}