import {
  getInspectionPhotoNotifyEmails,
  sendInspectionDamageFollowUpEmail,
} from "@/lib/email";
import {
  getInspectionByReportId,
  getInspectionProgress,
} from "@/lib/inspections";
import { getReport, updateReport } from "@/lib/store";
import { listReportIdsForDamageFollowUp } from "@/lib/store-supabase";
import { isSupabaseServerConfigured } from "@/lib/supabase/server";

function isLavDigitalReport(report: NonNullable<Awaited<ReturnType<typeof getReport>>>): boolean {
  return (
    report.lavContext?.productKind === "lender_asset_verification" &&
    report.lavContext.inspectionType === "digital"
  );
}

async function hasCompletedWalkaroundPhotos(
  reportId: string,
): Promise<boolean> {
  const inspection = await getInspectionByReportId(reportId);
  if (!inspection || inspection.status !== "complete") {
    return false;
  }
  return getInspectionProgress(inspection.photos).completed > 0;
}

/** Customer email when the report is ready (Insights+ damage or LAV digital capture complete). */
export async function notifyDamageAssessmentCompleteEmail(
  reportId: string,
): Promise<boolean> {
  let report = await getReport(reportId);
  if (!report || report.damageFollowUpEmailSentAt) {
    return false;
  }
  const lavDigital = isLavDigitalReport(report);
  const photosComplete = await hasCompletedWalkaroundPhotos(reportId);
  if (!lavDigital && !report.damage && !photosComplete) {
    return false;
  }

  const emails = getInspectionPhotoNotifyEmails(report);
  if (emails.length === 0) {
    return false;
  }

  report = (await getReport(reportId)) ?? report;

  let ok = true;
  for (const email of emails) {
    try {
      await sendInspectionDamageFollowUpEmail(report, email);
    } catch (err) {
      ok = false;
      console.error(
        `[damage-complete-email] failed for ${reportId} (${email}):`,
        err,
      );
    }
  }

  if (ok) {
    await updateReport(reportId, {
      damageFollowUpEmailSentAt: new Date().toISOString(),
    });
    return true;
  }

  return false;
}

export async function runDamageFollowUpEmailJob(): Promise<{
  scanned: number;
  sent: number;
  skipped: number;
}> {
  if (!isSupabaseServerConfigured()) {
    return { scanned: 0, sent: 0, skipped: 0 };
  }

  const reportIds = await listReportIdsForDamageFollowUp();
  let sent = 0;
  let skipped = 0;

  for (const reportId of reportIds) {
    const didSend = await notifyDamageAssessmentCompleteEmail(reportId);
    if (didSend) sent += 1;
    else skipped += 1;
  }

  return { scanned: reportIds.length, sent, skipped };
}
