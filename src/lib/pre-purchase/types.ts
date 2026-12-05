export type PrePurchaseBookingPayload = {
  bookingRef: string;
  submittedAt: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  vehicleOwnerName: string;
  vehicleOwnerPhone: string;
  suburb: string;
  postcode: string;
  /** Street address only (vehicle / inspection location). */
  addressLine: string;
  /** Australian state for inspection location (defaults to NSW in display when empty). */
  addressState: string;
  accessNotes: string;
  vehicleRego: string;
  vehicleColour: string;
  vehicleState: string;
  vehicleVin: string;
  vehicleMake: string;
  vehicleModel: string;
  vehicleYear: string;
  preferredWhen: string;
  sellerType: string;
  listingUrl: string;
  /** Price charged (inc GST); may be discounted via promo code. */
  priceIncGst: number;
  /** Promo applied at checkout, if any (e.g. AVFREE). */
  promoCode: string;
  vehicleCategory: string;
};
