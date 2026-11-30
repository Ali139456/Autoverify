/**
 * When false, Insights+ inspection submit saves photos only (no Ravin S3 / damage AI).
 * Lender digital capture never uses this flag (photos-only path).
 * Default: on — set `AUTOVERIFI_RAVIN_DAMAGE_ENABLED=false` to disable Insights+ Ravin.
 */
export function isRavinDamageAnalysisEnabled(): boolean {
  const raw = process.env.AUTOVERIFI_RAVIN_DAMAGE_ENABLED?.trim().toLowerCase();
  if (raw === "false") return false;
  return true;
}