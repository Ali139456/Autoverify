import { isAllowedPpsrCertificateUrl } from "./security/outbound-url";
import { generateSamplePpsrPdfBuffer } from "./sample-ppsr-pdf";
import {
  isSampleReportId,
} from "./ppsr-certificate-public";
import type { VehicleReport } from "./types";

export {
  SAMPLE_PPSR_CERTIFICATE_IMAGE,
  PPSR_CERTIFICATE_SHEET_COUNT,
  hasPpsrCertificate,
  isSampleReportId,
  ppsrCertificateProxyPath,
} from "./ppsr-certificate-public";

const FETCH_TIMEOUT_MS = 45_000;

export async function fetchPpsrCertificateBuffer(
  certificateUrl: string,
): Promise<Buffer | null> {
  const url = certificateUrl.trim();
  if (!isAllowedPpsrCertificateUrl(url)) return null;

  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers: { Accept: "application/pdf,*/*" },
    });
    if (!res.ok) return null;

    const buffer = Buffer.from(await res.arrayBuffer());
    if (buffer.length < 5 || buffer.subarray(0, 4).toString("ascii") !== "%PDF") {
      return null;
    }
    return buffer;
  } catch {
    return null;
  }
}

export async function mergePdfBuffers(
  primary: Buffer,
  appendix: Buffer,
): Promise<Buffer> {
  const { PDFDocument } = await import("pdf-lib");
  const merged = await PDFDocument.create();

  const primaryDoc = await PDFDocument.load(primary);
  const appendixDoc = await PDFDocument.load(appendix);

  const primaryPages = await merged.copyPages(
    primaryDoc,
    primaryDoc.getPageIndices(),
  );
  primaryPages.forEach((page) => merged.addPage(page));

  const appendixPages = await merged.copyPages(
    appendixDoc,
    appendixDoc.getPageIndices(),
  );
  appendixPages.forEach((page) => merged.addPage(page));

  return Buffer.from(await merged.save());
}

/** Tries stored URL, then a fresh AutoGrab generate when fetch fails (signed URLs expire). */
export async function resolvePpsrCertificateBuffer(
  report: VehicleReport,
): Promise<{ buffer: Buffer; certificateUrl?: string } | null> {
  if (isSampleReportId(report.id)) {
    const buffer = await generateSamplePpsrPdfBuffer(report);
    return buffer ? { buffer } : null;
  }

  const stored = report.registration.ppsrCertificateUrl?.trim() ?? "";
  if (stored) {
    const buffer = await fetchPpsrCertificateBuffer(stored);
    if (buffer) return { buffer };
  }

  const { refreshPpsrCertificateSummary } = await import("./autograb");
  const refreshed = await refreshPpsrCertificateSummary(report.vehicle);
  const freshUrl = refreshed?.certificateUrl?.trim() ?? "";
  if (!freshUrl || freshUrl === stored) return null;

  const buffer = await fetchPpsrCertificateBuffer(freshUrl);
  if (!buffer) return null;
  return { buffer, certificateUrl: freshUrl };
}

export async function fetchPpsrCertificateForReport(
  report: VehicleReport,
): Promise<Buffer | null> {
  const resolved = await resolvePpsrCertificateBuffer(report);
  return resolved?.buffer ?? null;
}

/** Purchase email: refresh PPSR from AutoGrab when the stored certificate URL is missing. */
export async function fetchPpsrCertificateForPurchaseEmail(
  report: VehicleReport,
): Promise<Buffer | null> {
  if (isSampleReportId(report.id)) {
    return generateSamplePpsrPdfBuffer(report);
  }

  const resolved = await resolvePpsrCertificateBuffer(report);
  return resolved?.buffer ?? null;
}
