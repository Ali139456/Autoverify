import type { VehicleReport } from "@/lib/types";

/** Set when the vendor saves odometer on the digital capture link. */
export const LAV_CAPTURE_ODOMETER_SOURCE =
  "Odometer reading supplied during image capture.";

export function lavCaptureOdometerWasSavedOnLink(
  report:
    | Pick<VehicleReport, "lavContext" | "vehicle">
    | {
        lavContext?: VehicleReport["lavContext"];
        vehicle: Pick<VehicleReport["vehicle"], "odometer" | "odometerSource">;
      }
    | null
    | undefined,
): boolean {
  if (!report?.lavContext) return false;
  return (
    report.vehicle.odometerSource?.trim() === LAV_CAPTURE_ODOMETER_SOURCE &&
    report.vehicle.odometer != null
  );
}

/** Odometer input on `/inspect/…` — empty unless the vendor already saved it on this link. */
export function lavInspectInitialOdometerKm(
  report: Pick<VehicleReport, "lavContext" | "vehicle"> | null | undefined,
): string {
  if (!lavCaptureOdometerWasSavedOnLink(report)) return "";
  return String(report!.vehicle.odometer);
}

/** VIN transcription field on `/inspect/…` — empty until the vendor saves from the ID image. */
export function lavInspectInitialCaptureVin(
  report: Pick<VehicleReport, "lavContext" | "lavVerification" | "vehicle"> | null | undefined,
): string {
  if (!report?.lavContext) return "";
  if (!report.lavVerification?.vinConfirmedFromCapture) return "";
  return (
    report.lavVerification.vin?.trim() ||
    report.vehicle.vin?.trim() ||
    ""
  );
}

export function lavInspectInitialLookupIdentifier(
  report: VehicleReport | null | undefined,
): string {
  if (!report?.lavContext) return "";
  return (
    report.vehicle.rego?.trim() ||
    report.lavVerification?.rego?.trim() ||
    ""
  );
}