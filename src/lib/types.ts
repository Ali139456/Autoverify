export type AustralianState =
  | "ACT"
  | "NSW"
  | "NT"
  | "QLD"
  | "SA"
  | "TAS"
  | "VIC"
  | "WA";

export interface VehicleIdentity {
  rego: string;
  state: AustralianState;
  vin: string;
  make: string;
  model: string;
  variant: string;
  series: string;
  year: number;
  bodyType: string;
  fuelType: string;
  transmission: string;
  engine: string;
  colour: string;
  odometer: number | null;
  /** Where the odometer reading came from, when known. */
  odometerSource?: string | null;
  /**
   * Historical odometer readings from registration/inspection records, when a data
   * source supplies them. Empty/undefined → "No odometer history reported".
   */
  /** Listing-based readings; `source` is a generic label — never a marketplace name. */
  odometerHistory?: { date: string; odometer: number; source?: string | null }[] | null;
  ancapRating?: string | null;
  warrantyRemaining?: string | null;
  pPlateLegal?: string | null;
  doors?: number | null;
  seats?: number | null;
  /** Hero / sample vehicle image for reports. */
  heroImageUrl?: string | null;
  /** Shown under hero images sourced from stock or generated catalog photos. */
  heroImageDisclaimer?: string | null;
  heroImageKind?: "listing" | "stock" | "generated" | null;
}

export interface RegistrationInfo {
  status: "Registered" | "Unregistered" | "Suspended" | "Expired";
  expiryDate: string | null;
  stolen: boolean;
  writtenOff: boolean;
  writeOffDetails: string | null;
  ppsrEncumbrance: boolean;
  financeOwing: boolean;
  financeDetails: string | null;
  /** Safety recalls flagged on the PPSR / NEVDIS certificate when available. */
  hasSafetyRecalls?: boolean | null;
  /** Official PPSR certificate PDF URL when generated via AutoGrab. */
  ppsrCertificateUrl?: string | null;
}

export interface VehicleFactoryFeature {
  code?: string | null;
  label: string;
}

export interface VehicleSpecSheet {
  capturedAt: string;
  dataRows: { label: string; value: string }[];
  factoryFeatures: VehicleFactoryFeature[];
}

/** OEM warranty + service intervals (InfoAgent Warranty & Service API). */
export interface ManufacturerWarrantyServiceInfo {
  warrantyYears: number | null;
  warrantyKm: number | null;
  /** When true, display “unlimited kilometres” instead of a numeric km cap. */
  warrantyKmUnlimited?: boolean;
  warrantyAntiCorrosionYears: number | null;
  regularServiceKm: number | null;
  regularServiceMonths: number | null;
  firstServiceKm?: number | null;
  firstServiceMonths?: number | null;
  warrantyCustomerAssist?: string | null;
  warrantyExtraInfo?: string | null;
  hvBatteryWarrantyKm?: number | null;
  hvBatteryWarrantyKmUnlimited?: boolean;
  hvBatteryWarrantyYears?: number | null;
  hvWarrantyExtraInfo?: string | null;
  /** YYYY-MM compliance plate month — basis for warranty period (not explicit start/end in API). */
  compliancePlate?: string | null;
}

export interface ValuationInfo {
  retailLow: number;
  retailHigh: number;
  tradeLow: number;
  tradeHigh: number;
  privateLow: number;
  privateHigh: number;
  confidence: "High" | "Medium" | "Low";
}

export interface FutureValuePoint {
  /** Years from today (0 = present). */
  yearsAhead: number;
  odometer: number;
  value: number;
  confidence: number;
}

export interface FutureValueInfo {
  source: "autograb" | "estimated";
  yearlyKms: number;
  predictions: FutureValuePoint[];
}

export interface MarketListing {
  title: string;
  price: number;
  odometer: number;
  location: string;
  daysListed: number;
}

export interface MarketInfo {
  averagePrice: number;
  medianPrice: number;
  averageOdometer?: number;
  coverImageUrl?: string;
  /** Listing photo from a comparable lead matching the vehicle colour, when available. */
  colourMatchedCoverImageUrl?: string;
  activeListings: number;
  averageDaysOnMarket: number;
  comparableListings: MarketListing[];
}

export interface AiInsights {
  riskScore: number; // 0-100, lower = safer
  riskLabel: "Low Risk" | "Moderate Risk" | "High Risk";
  riskFactors: string[];
  buyRecommendation: string;
  summary: string;
}

export interface DamageFinding {
  panel: string;
  type: string;
  severity: "Minor" | "Moderate" | "Severe";
  confidence: number;
  repairEstimate: number;
  description?: string;
  /** Close-up photo of the damage area when available. */
  imageUrl?: string | null;
}

export interface DamageAnalysis {
  analyzedPhotos: number;
  findings: DamageFinding[];
  overallCondition: "Excellent" | "Good" | "Fair" | "Poor";
  totalRepairEstimate: number;
}

export type ReportStatus = "pending_payment" | "paid";

export type ReportTier = "insights" | "insights_plus";

export type InspectionStatus =
  | "pending"
  | "in_progress"
  | "uploaded"
  | "processing"
  | "complete"
  | "failed"
  | "expired";

export interface InspectionPhoto {
  angle: string;
  label: string;
  storagePath: string;
  uploadedAt: string;
  /** Device time when the photo was taken (ISO), when provided by the capture UI. */
  capturedAt?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  locationAccuracyM?: number | null;
  /** Reverse-geocoded place (street/suburb, state, postcode, country) when available. */
  locationLabel?: string | null;
  /** Ravin Inspector Lite source URL when photos arrive via webhook. */
  externalUrl?: string;
}

export interface InspectionSession {
  id: string;
  reportId: string;
  accessToken: string;
  status: InspectionStatus;
  phone: string | null;
  photos: InspectionPhoto[];
  ravinInspectionId: string | null;
  ravinInviteUrl: string | null;
  /** Webhook body + last S3 ingest trace (ops / Ravin support). */
  ravinPayload?: unknown;
  expiresAt: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Lender Asset Verification — one report row per booked asset. */
export type LavAssetContext = {
  bookingRef: string;
  assetIndex: number;
  assetType: string;
  inspectionType: "digital" | "physical";
  productKind: "lender_asset_verification";
};

export type LavVerificationSummary = {
  vehicleMake: string;
  vehicleModel: string;
  badge: string | null;
  colour: string | null;
  buildOrCompliance: string | null;
  vin: string | null;
  rego: string | null;
  state: AustralianState | null;
  identifiersMatched: boolean;
  autograbSource: "live" | "manual" | "demo";
  /** True when the vendor typed and saved the VIN from the identification photo on the capture link. */
  vinConfirmedFromCapture?: boolean;
};

export interface VehicleReport {
  id: string;
  createdAt: string;
  status: ReportStatus;
  tier?: ReportTier;
  lavContext?: LavAssetContext | null;
  lavVerification?: LavVerificationSummary | null;
  /** Vendor-selected overall condition (digital self inspection — no AI). */
  lavConditionGrade?: "good" | "fair" | "poor" | null;
  customerEmail?: string | null;
  customerFirstName?: string | null;
  customerLastName?: string | null;
  customerPostcode?: string | null;
  customerBirthDate?: string | null;
  /** Advertised / purchase price entered at checkout (AUD). */
  advertisedPrice?: number | null;
  customerPhone?: string | null;
  ownerPhone?: string | null;
  /** Set when this Insights+ report was created by upgrading a purchased Insights report. */
  upgradedFromReportId?: string | null;
  /** When owner walkaround was submitted and Ravin processing started. */
  damageProcessingStartedAt?: string | null;
  /** When Ravin / demo analysis finished and damage was merged onto the report. */
  damageAnalysisCompletedAt?: string | null;
  /** When the post-analysis completion email was sent (PDF + report links). */
  damageFollowUpEmailSentAt?: string | null;
  /** Mirrors `reports.status` workflow column (awaiting_inspection, complete, …). */
  workflowStatus?: string | null;
  stripeSessionId: string | null;
  vehicle: VehicleIdentity;
  registration: RegistrationInfo;
  valuation: ValuationInfo;
  futureValue?: FutureValueInfo | null;
  market: MarketInfo;
  ai: AiInsights;
  damage: DamageAnalysis | null;
  vehicleSpec?: VehicleSpecSheet | null;
  manufacturerWarrantyService?: ManufacturerWarrantyServiceInfo | null;
}
