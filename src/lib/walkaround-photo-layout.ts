import { chunkItems } from "./factory-equipment-layout";

/**
 * Walkaround grid on the first Insights+ photo sheet (title block + 4-column grid).
 * Sized for print CSS tile height (~24mm image + caption) on one A4 pinned sheet.
 */
export const WALKAROUND_PHOTOS_FIRST_PRINT_SHEET = 12;

/** Continuation sheets (compact subtitle only, no main title block). */
export const WALKAROUND_PHOTOS_CONTINUATION_PRINT_SHEET = 16;

export function chunkWalkaroundPhotosForPrint<T>(photos: T[]): T[][] {
  if (photos.length === 0) return [[]];
  const first = photos.slice(0, WALKAROUND_PHOTOS_FIRST_PRINT_SHEET);
  const rest = photos.slice(WALKAROUND_PHOTOS_FIRST_PRINT_SHEET);
  if (rest.length === 0) return [first];
  return [first, ...chunkItems(rest, WALKAROUND_PHOTOS_CONTINUATION_PRINT_SHEET)];
}

export function countWalkaroundPrintSheets(photoCount: number): number {
  if (photoCount <= 0) return 1;
  return chunkWalkaroundPhotosForPrint(
    Array.from({ length: photoCount }, (_, i) => i),
  ).length;
}