import { getBaseUrl } from "@/lib/stripe";
import { getReport, updateReport } from "@/lib/store";
import {
  countInspectionSessionsForReport,
  createInspection,
  getInspectionByReportId,
  getInspectionOwnerUrl,
  isInspectionExpired,
  updateInspection,
} from "@/lib/inspections";
import { isSupabaseServerConfigured } from "@/lib/supabase/server";
import {
  coerceRavinInspectorLiteUrl,
  createRavinPartnerInvite,
  isRavinInspectorLiteUrl,
  isRavinPartnerConfigured,
} from "@/lib/ravin-partner";
import { hasDamageAnalysis } from "@/lib/pricing";
import { normalizeAuMobile } from "@/lib/phone";
import {
  isSmsConfigured,
  SMS_NOT_CONFIGURED_MESSAGE,
  sendInspectionLinkSms,
} from "@/lib/sms";
import { isAutoVerifiReportId } from "@/lib/ravin-report-trace";

export type StartReportInspectionInput = {
  reportId: string;
  customerPhone?: string | null;
  ownerPhone?: string | null;
  sendSms?: boolean;
  refreshRavinInvite?: boolean;
};

export type StartReportInspectionResult = {
  inspectionId: string;
  inspectUrl: string;
  internalInspectUrl: string;
  ravinInviteUrl: string | null;
  provider: "internal";
  ravinWarning: string | null;
  ravinConfigured: boolean;
  expiresAt: string | null;
  ownerPhone: string;
  customerPhone: string | null;
  smsSent: boolean;
  smsSentToOwner: boolean;
  smsSentToPurchaser: boolean;
  smsError: string | null;
  smsNotice: string | null;
};

export class StartReportInspectionError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "StartReportInspectionError";
  }
}

/** Create or resume the mobile photo inspection for an Insights+ report. */
export async function startReportInspection(
  input: StartReportInspectionInput,
): Promise<StartReportInspectionResult> {
  if (!isSupabaseServerConfigured()) {
    throw new StartReportInspectionError(
      "Inspections require Supabase to be configured.",
      503,
    );
  }

  const reportId = input.reportId.trim().toUpperCase();
  if (!reportId || !isAutoVerifiReportId(reportId)) {
    throw new StartReportInspectionError("Report ID is required.", 400);
  }

  const report = await getReport(reportId);
  if (!report || report.status !== "paid") {
    throw new StartReportInspectionError(
      "Report not found or not unlocked.",
      404,
    );
  }

  if (!hasDamageAnalysis(report.tier)) {
    throw new StartReportInspectionError(
      "AI photo inspection is included with Auto Verifi Insights+ only.",
      403,
    );
  }

  const customerPhone =
    normalizeAuMobile(String(input.customerPhone ?? "")) ??
    report.customerPhone ??
    null;
  const ownerPhone =
    normalizeAuMobile(String(input.ownerPhone ?? "")) ??
    report.ownerPhone ??
    null;

  if (!ownerPhone) {
    throw new StartReportInspectionError(
      "Vehicle owner mobile number is required for the inspection link.",
      400,
    );
  }

  let inspection = await getInspectionByReportId(reportId);
  const createdNewInspection =
    !inspection || isInspectionExpired(inspection);
  if (createdNewInspection) {
    inspection = await createInspection({ reportId, phone: ownerPhone });
  }
  if (!inspection) {
    throw new StartReportInspectionError(
      "Could not create or load inspection session.",
      500,
    );
  }

  const baseUrl = getBaseUrl();
  const ownerEntryUrl = getInspectionOwnerUrl(
    { accessToken: inspection.accessToken },
    baseUrl,
  );

  let ravinInviteUrl: string | null = inspection.ravinInviteUrl
    ? coerceRavinInspectorLiteUrl(inspection.ravinInviteUrl)
    : null;
  if (ravinInviteUrl && ravinInviteUrl !== inspection.ravinInviteUrl) {
    await updateInspection(inspection.id, { ravinInviteUrl });
  }

  let inspectUrl = ownerEntryUrl;
  let ravinWarning: string | null = null;

  const refreshRavinInvite = Boolean(input.refreshRavinInvite);
  const storedRavinNeedsLite =
    ravinInviteUrl !== null && !isRavinInspectorLiteUrl(ravinInviteUrl);
  if (
    isRavinPartnerConfigured() &&
    (!ravinInviteUrl || refreshRavinInvite || storedRavinNeedsLite)
  ) {
    try {
      const invite = await createRavinPartnerInvite({
        claimId: reportId,
        lp: report.vehicle.rego,
        state: report.vehicle.state,
      });
      ravinInviteUrl = coerceRavinInspectorLiteUrl(invite.inviteUrl);
      inspectUrl = ownerEntryUrl;

      await updateInspection(inspection.id, {
        ravinInspectionId: invite.invitationId,
        ravinInviteUrl,
        status: "pending",
      });
    } catch (ravinErr) {
      console.error("[inspection-start] Ravin partner invite failed:", ravinErr);
      inspectUrl = ownerEntryUrl;
      ravinWarning =
        ravinErr instanceof Error
          ? ravinErr.message
          : "Ravin link unavailable; using Auto Verifi mobile inspection.";
    }
  }

  await updateReport(reportId, {
    workflowStatus: "awaiting_inspection",
    customerPhone,
    ownerPhone,
  });

  let smsSent = false;
  let smsSentToOwner = false;
  let smsSentToPurchaser = false;
  let smsError: string | null = null;
  let smsNotice: string | null = null;

  const requestInitialSms = input.sendSms === true;
  const inspectionSessionCount =
    await countInspectionSessionsForReport(reportId);
  const isFirstInspectionSessionEver = inspectionSessionCount <= 1;
  const shouldSendInitialLinkSms =
    requestInitialSms &&
    createdNewInspection &&
    isFirstInspectionSessionEver;

  if (!isSmsConfigured()) {
    smsError = SMS_NOT_CONFIGURED_MESSAGE;
  } else if (shouldSendInitialLinkSms) {
    const vehicleLabel = `${report.vehicle.year} ${report.vehicle.make} ${report.vehicle.model}`;
    const sendToPurchaser =
      customerPhone !== null && customerPhone !== ownerPhone;

    try {
      await sendInspectionLinkSms({
        to: ownerPhone,
        inspectUrl,
        vehicleLabel,
        recipient: "owner",
      });
      smsSentToOwner = true;
      smsSent = true;
    } catch (err) {
      smsError =
        err instanceof Error ? err.message : "Could not send inspection SMS.";
    }

    if (sendToPurchaser && !smsError) {
      try {
        await sendInspectionLinkSms({
          to: customerPhone,
          inspectUrl,
          vehicleLabel,
          recipient: "purchaser",
        });
        smsSentToPurchaser = true;
      } catch (err) {
        const purchaserMsg =
          err instanceof Error ? err.message : "Could not send purchaser SMS.";
        smsError = smsSentToOwner
          ? `Owner SMS sent. Purchaser SMS failed: ${purchaserMsg}`
          : purchaserMsg;
      }
    }
  } else if (createdNewInspection && requestInitialSms && !isFirstInspectionSessionEver) {
    smsNotice =
      "A new inspection link was created. Open the QR code and tap Send SMS link if the owner needs the text again.";
  } else if (requestInitialSms) {
    smsNotice =
      "An inspection link was already created for this report. Open the QR code and tap Send SMS link if the owner needs the text again.";
  }

  return {
    inspectionId: inspection.id,
    inspectUrl,
    internalInspectUrl: ownerEntryUrl,
    ravinInviteUrl,
    provider: "internal",
    ravinWarning,
    ravinConfigured: isRavinPartnerConfigured(),
    expiresAt: inspection.expiresAt,
    ownerPhone,
    customerPhone,
    smsSent,
    smsSentToOwner,
    smsSentToPurchaser,
    smsError,
    smsNotice,
  };
}

/** After Insights+ payment, create the inspection and text the capture link (best-effort). */
export async function ensureInsightsPlusInspectionAfterPayment(
  reportId: string,
): Promise<void> {
  try {
    const report = await getReport(reportId);
    if (!report || report.status !== "paid" || !hasDamageAnalysis(report.tier)) {
      return;
    }
    const result = await startReportInspection({
      reportId,
      sendSms: true,
    });
    if (result.smsError) {
      console.warn(
        `[insights+ post-payment] inspection SMS for ${reportId}: ${result.smsError}`,
      );
    }
  } catch (err) {
    console.error(
      `[insights+ post-payment] could not start inspection for ${reportId}:`,
      err,
    );
  }
}