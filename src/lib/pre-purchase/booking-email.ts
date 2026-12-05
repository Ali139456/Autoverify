import { sendContactFormEmail } from "@/lib/email";
import { PPI_PRICE_INC_GST } from "./parse-booking-body";
import { formatPpiVehicleAddress } from "./format-vehicle-address";
import type { PrePurchaseBookingPayload } from "./types";

function formatPayload(payload: PrePurchaseBookingPayload): string {
  return [
    `Booking ref: ${payload.bookingRef}`,
    "",
    `Contact: ${payload.contactName}`,
    `Email: ${payload.contactEmail}`,
    `Phone: ${payload.contactPhone}`,
    "",
    payload.vehicleOwnerName
      ? `Vehicle owner: ${payload.vehicleOwnerName}`
      : null,
    payload.vehicleOwnerPhone
      ? `Owner mobile: ${payload.vehicleOwnerPhone}`
      : null,
    payload.vehicleOwnerName
      ? `Vehicle address: ${formatPpiVehicleAddress(payload)}`
      : `Location: ${formatPpiVehicleAddress(payload)}`,
    `Seller: ${payload.sellerType || "—"}`,
    payload.listingUrl ? `Listing: ${payload.listingUrl}` : null,
    `Notes: ${payload.accessNotes || "—"}`,
    `Preferred date: ${payload.preferredWhen || "—"}`,
    "",
    `Vehicle type: ${payload.vehicleCategory || "passenger"}`,
    `Vehicle: ${payload.vehicleYear} ${payload.vehicleMake} ${payload.vehicleModel}`,
    `Colour: ${payload.vehicleColour || "—"}`,
    `Rego: ${payload.vehicleRego} (${payload.vehicleState})`,
    `VIN: ${payload.vehicleVin || "—"}`,
    "",
    payload.promoCode
      ? `Promo: ${payload.promoCode}`
      : null,
    payload.priceIncGst > 0
      ? `Paid: $${payload.priceIncGst.toFixed(2)} inc GST`
      : `Paid: $0 (fee ${PPI_PRICE_INC_GST} inc GST waived${payload.promoCode ? ` — ${payload.promoCode}` : ""})`,
  ]
    .filter((line): line is string => line != null)
    .join("\n");
}

export async function notifyPrePurchaseBooking(
  payload: PrePurchaseBookingPayload,
  paid: boolean,
): Promise<void> {
  await sendContactFormEmail({
    name: payload.contactName,
    email: payload.contactEmail,
    phone: payload.contactPhone,
    subject: `${paid ? "Paid" : "Pending"} pre-purchase inspection ${payload.bookingRef}`,
    message: formatPayload(payload),
  });
}
