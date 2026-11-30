import { REPORT_GENERAL_DISCLAIMER_PARAGRAPHS } from "@/lib/report-disclaimer";

export const LAV_REPORT_DISCLAIMER_TITLE = "Disclaimer";

export const LAV_REPORT_DISCLAIMER_SECTIONS: {
  heading: string;
  paragraphs: string[];
}[] = [
  {
    heading: "Purpose and Scope",
    paragraphs: [
      "This report has been prepared by Auto Verifi solely for the purpose of vehicle asset verification in connection with a lender's finance application, asset security assessment or ongoing asset verification requirements. It is not a comprehensive vehicle inspection, mechanical assessment, valuation or certification of ownership.",
    ],
  },
  {
    heading: "Inspection Methodology and Digital Data Capture",
    paragraphs: [
      "Auto Verifi's Lender Asset Verification Inspection may be conducted through a guided digital self-inspection completed by the vehicle owner, customer, or an authorised third party, or through a physical inspection undertaken by an Auto Verifi inspector or authorised inspection partner.",
      "Vehicle images, identification details, inspection date, time and geographic location may be captured and recorded using Auto Verifi's digital inspection platform, device metadata and location services.",
      "While reasonable measures are taken to support data accuracy and integrity, information captured or submitted may contain errors, omissions or inaccuracies. Date, time and location records may be affected by device settings, GPS availability, network connectivity and other technical factors.",
      "Where a digital self-inspection is undertaken, Auto Verifi relies on the information and images submitted by the person completing the inspection and does not independently physically inspect the vehicle.",
      "The inspection provides a record of the vehicle and its observable identification details at the time of data capture. It does not independently establish or guarantee the authenticity of the vehicle, its identifiers, legal ownership, title or the absence of fraud, tampering or misrepresentation.",
    ],
  },
  {
    heading: "Inspection Limitations",
    paragraphs: [
      "The inspection is limited to the information, images and vehicle attributes captured and recorded at the time of assessment. Unless expressly stated otherwise, Auto Verifi does not: guarantee the authenticity, originality or integrity of the VIN, engine number, registration plates or other vehicle identifiers; certify the vehicle's mechanical condition, roadworthiness, safety, structural integrity or fitness for purpose; guarantee legal ownership, clear title, absence of encumbrances or freedom from fraud, theft or misrepresentation; verify the accuracy of the odometer reading or the vehicle's complete history; or warrant that all damage, defects, alterations or discrepancies have been identified.",
    ],
  },
  {
    heading: "Reliance and Liability",
    paragraphs: [
      "This report provides supporting information for asset verification purposes only. Any finance approval, lending, valuation or security decision remains the sole responsibility of the lender. Auto Verifi does not guarantee the accuracy or completeness of information obtained from third-party sources or generated through automated assessment processes. To the extent permitted by applicable law, Auto Verifi excludes liability for losses arising from reliance on inaccurate, incomplete or misleading information, except to the extent caused by its own negligence, breach of contract or other liability that cannot lawfully be excluded.",
    ],
  },
  {
    heading: "Legal and Regulatory Requirements",
    paragraphs: [
      "This report does not replace any identity verification, anti-money laundering, responsible lending, security registration, title verification or other due diligence obligations applicable to the lender under Australian law. Nothing in this disclaimer excludes, restricts or modifies any rights, guarantees or remedies that cannot lawfully be excluded under the Australian Consumer Law or other applicable legislation.",
    ],
  },
  {
    heading: "Report Validity",
    paragraphs: [
      "The findings reflect the vehicle and information available at the recorded inspection date and time only. Auto Verifi does not warrant the vehicle's subsequent condition, location, possession or ownership.",
    ],
  },
];

export const LAV_REPORT_DISCLAIMER_FOOTER =
  "© Auto Verifi. All rights reserved. Confidential – prepared for the commissioning client and its authorised representatives.";

/** LAV reports: general disclaimer without the physical-inspection sentence. */
export function lavGeneralDisclaimerParagraphs(): string[] {
  const [terms, information, purpose] = REPORT_GENERAL_DISCLAIMER_PARAGRAPHS;
  const purposeBody = purpose
    .replace(
      /\s*Where appropriate, users should independently verify material information and obtain a physical vehicle inspection before making a decision\./,
      "",
    )
    .trim();
  return [terms, information, purposeBody];
}