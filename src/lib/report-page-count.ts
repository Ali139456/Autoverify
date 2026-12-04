export const KEY_INSIGHTS_PER_SHEET = 4;

export function countKeyInsightSheets(insightCount: number): number {
  return Math.max(1, Math.ceil(insightCount / KEY_INSIGHTS_PER_SHEET));
}

/** Extra full pages after page 1 (overview + first row of insights). Remainder shares one sheet. */
export function countKeyInsightContinuationSheets(insightCount: number): number {
  return insightCount > KEY_INSIGHTS_PER_SHEET ? 1 : 0;
}

import { FACTORY_FEATURES_PER_PRINT_SHEET } from "./factory-equipment-layout";
import { PPSR_CERTIFICATE_SHEET_COUNT } from "./ppsr-certificate-public";
import { countWalkaroundPrintSheets } from "./walkaround-photo-layout";

export { FACTORY_FEATURES_PER_PRINT_SHEET };

export function countVehicleSpecSheets(
  hasVehicleSpecSheet: boolean,
  factoryFeatureCount: number,
): number {
  if (!hasVehicleSpecSheet) return 0;
  if (factoryFeatureCount <= 0) return 1;
  return 1 + Math.ceil(factoryFeatureCount / FACTORY_FEATURES_PER_PRINT_SHEET);
}

export function countVehicleReportPages(
  includesDamage: boolean,
  hasPpsrAppendix: boolean,
  hasVehicleSpecSheet = false,
  hasFactoryFeatures = false,
  _hasAdditionalInspectionPhotos = true,
  _keyInsightCount?: number,
  factoryFeatureCount = 0,
  walkaroundPhotoCount = 0,
): number {
  void _keyInsightCount;
  let pages = 2; // Overview + key insights (PDF; browser print may combine on one sheet)
  pages += 2; // Valuations + market data; P-plate & ride-share
  if (hasVehicleSpecSheet) {
    pages += countVehicleSpecSheets(
      true,
      hasFactoryFeatures ? Math.max(factoryFeatureCount, 1) : 0,
    );
  }
  if (includesDamage) {
    pages += countWalkaroundPrintSheets(walkaroundPhotoCount);
    if (_hasAdditionalInspectionPhotos) pages += 1; // Additional photos (keys, registration papers)
  }
  pages += 1; // Next steps to purchase + general disclaimer
  if (hasPpsrAppendix) pages += PPSR_CERTIFICATE_SHEET_COUNT;
  return pages;
}
