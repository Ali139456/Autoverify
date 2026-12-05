import type { PrePurchaseBookingPayload } from "./types";

export function ppiLocationState(
  payload: Pick<PrePurchaseBookingPayload, "addressState">,
): string {
  return payload.addressState?.trim() || "NSW";
}

/** Street + suburb/state/postcode for confirmations and ops email. */
export function formatPpiVehicleAddress(
  payload: Pick<
    PrePurchaseBookingPayload,
    "addressLine" | "suburb" | "postcode" | "addressState"
  >,
): string {
  const street = payload.addressLine?.trim();
  const suburb = payload.suburb?.trim();
  const state = ppiLocationState(payload);
  const postcode = payload.postcode?.trim();
  const locality = [suburb, state, postcode].filter(Boolean).join(" ");
  if (street && locality) return `${street}, ${locality}`;
  if (street) return street;
  if (locality) return locality;
  return "—";
}