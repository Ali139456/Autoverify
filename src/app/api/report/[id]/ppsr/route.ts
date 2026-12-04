import { NextRequest, NextResponse } from "next/server";
import { resolvePpsrCertificateBuffer } from "@/lib/ppsr-certificate";
import { getReport, updateReport } from "@/lib/store";
import {
  isAutoVerifiReportId,
  parseReportIdFromRouteParam,
} from "@/lib/ravin-report-trace";
import { guardRateLimit } from "@/lib/security";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const rateLimited = guardRateLimit(req, "report-ppsr", 60, 60 * 60 * 1000);
  if (rateLimited) return rateLimited;

  const { id: rawId } = await params;
  const id = parseReportIdFromRouteParam(rawId);
  if (!isAutoVerifiReportId(id)) {
    return NextResponse.json({ error: "Report not found." }, { status: 404 });
  }

  const report = await getReport(id);

  if (!report) {
    return NextResponse.json({ error: "Report not found." }, { status: 404 });
  }
  if (report.status !== "paid") {
    return NextResponse.json(
      { error: "Report has not been purchased." },
      { status: 403 },
    );
  }

  const resolved = await resolvePpsrCertificateBuffer(report);
  if (!resolved) {
    const hadUrl = Boolean(report.registration.ppsrCertificateUrl?.trim());
    return NextResponse.json(
      {
        error: hadUrl
          ? "Unable to retrieve the PPSR certificate."
          : "No PPSR certificate is available for this report.",
      },
      { status: hadUrl ? 502 : 404 },
    );
  }

  if (
    resolved.certificateUrl &&
    resolved.certificateUrl !== report.registration.ppsrCertificateUrl?.trim()
  ) {
    await updateReport(id, {
      registration: {
        ...report.registration,
        ppsrCertificateUrl: resolved.certificateUrl,
      },
    });
  }

  const buffer = resolved.buffer;

  const identifier = report.vehicle.rego || report.vehicle.vin || report.id;

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="PPSR-Certificate-${identifier}.pdf"`,
      "Cache-Control": "private, max-age=3600",
    },
  });
}
