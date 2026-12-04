import { NextRequest, NextResponse } from "next/server";
import {
  StartReportInspectionError,
  startReportInspection,
} from "@/lib/inspection-start-service";
import { isSupabaseServerConfigured } from "@/lib/supabase/server";
import { isAutoVerifiReportId } from "@/lib/ravin-report-trace";
import {
  clampText,
  guardBrowserPost,
  readBoundedJson,
} from "@/lib/security";

export async function POST(req: NextRequest) {
  const blocked = guardBrowserPost(req, "inspections-start", 30, 60 * 60 * 1000);
  if (blocked) return blocked;

  if (!isSupabaseServerConfigured()) {
    return NextResponse.json(
      { error: "Inspections require Supabase to be configured." },
      { status: 503 },
    );
  }

  try {
    const body = (await readBoundedJson(req)) as Record<string, unknown>;
    const reportId = clampText(body.reportId, 64).toUpperCase();

    if (!reportId || !isAutoVerifiReportId(reportId)) {
      return NextResponse.json({ error: "Report ID is required." }, { status: 400 });
    }

    const result = await startReportInspection({
      reportId,
      customerPhone: String(body.customerPhone ?? ""),
      ownerPhone: String(body.ownerPhone ?? ""),
      sendSms: body.sendSms === true,
      refreshRavinInvite: Boolean(body.refreshRavinInvite),
    });

    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof Error && err.message === "PAYLOAD_TOO_LARGE") {
      return NextResponse.json({ error: "Request too large." }, { status: 413 });
    }
    if (err instanceof StartReportInspectionError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    const message =
      err instanceof Error ? err.message : "Could not start inspection.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}