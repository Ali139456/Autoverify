import {
  INSPECTION_ANGLES,
  isPrimaryWalkaroundInspectionAngle,
} from "@/lib/inspection-angles";
import type { InspectionPhoto } from "@/lib/types";

export const INSIGHTS_PLUS_MISSING_PHOTO_LABEL = "Image not captured";

export type InsightsPlusPhotoSlot = {
  angleId: string;
  photo: InspectionPhoto | null;
};

function photoForAngle(
  photos: InspectionPhoto[],
  angleId: string,
): InspectionPhoto | null {
  const id = angleId.trim().toLowerCase();
  return photos.find((p) => p.angle.trim().toLowerCase() === id) ?? null;
}

/** Guided Insights+ walkaround tiles (excludes keys + registration papers). */
export function countInsightsPlusWalkaroundSlots(): number {
  return INSPECTION_ANGLES.filter((angle) =>
    isPrimaryWalkaroundInspectionAngle(angle.id),
  ).length;
}

export function buildInsightsPlusWalkaroundSlots(
  photos: InspectionPhoto[],
): InsightsPlusPhotoSlot[] {
  return INSPECTION_ANGLES.filter((angle) =>
    isPrimaryWalkaroundInspectionAngle(angle.id),
  ).map((angle) => ({
    angleId: angle.id,
    photo: photoForAngle(photos, angle.id),
  }));
}