import { resolveReportWorkflowDbStatus } from "./report-workflow-status";
import { VehicleReport } from "./types";
import { createServerClient } from "./supabase/server";

type ReportRow = {
  id: string;
  status: string;
  rego: string | null;
  state: string | null;
  vin: string | null;
  customer_phone: string | null;
  owner_phone: string | null;
  customer_email: string | null;
  history_data: VehicleReport | null;
  damage_data: VehicleReport["damage"];
  ravin_payload: unknown;
  stripe_session_id: string | null;
  created_at: string;
  updated_at: string;
};

function rowToReport(row: ReportRow): VehicleReport {
  const base = row.history_data;
  if (!base) {
    throw new Error(`Report ${row.id} is missing history_data.`);
  }

  const paidStatuses = new Set([
    "paid",
    "history_ready",
    "awaiting_inspection",
    "processing_ravin",
    "complete",
  ]);

  const paymentStatus = paidStatuses.has(row.status) ? "paid" : "pending_payment";
  const workflowStatus =
    base.workflowStatus?.trim() ||
    (paidStatuses.has(row.status) && row.status !== "paid"
      ? row.status
      : null);

  return {
    ...base,
    id: row.id,
    createdAt: base.createdAt ?? row.created_at,
    status: paymentStatus,
    workflowStatus: workflowStatus ?? base.workflowStatus ?? null,
    stripeSessionId: row.stripe_session_id ?? base.stripeSessionId,
    customerEmail: row.customer_email ?? base.customerEmail ?? null,
    customerPhone: row.customer_phone ?? base.customerPhone ?? null,
    ownerPhone: row.owner_phone ?? base.ownerPhone ?? null,
    damage: row.damage_data ?? base.damage ?? null,
  };
}

function reportToRow(report: VehicleReport, dbStatus: string) {
  const history: VehicleReport = {
    ...report,
    workflowStatus: report.workflowStatus ?? dbStatus,
  };

  return {
    id: report.id,
    status: dbStatus,
    rego: report.vehicle.rego,
    state: report.vehicle.state,
    vin: report.vehicle.vin,
    history_data: history,
    damage_data: report.damage,
    stripe_session_id: report.stripeSessionId,
    customer_email: report.customerEmail ?? null,
    customer_phone: report.customerPhone ?? null,
    owner_phone: report.ownerPhone ?? null,
  };
}

export async function saveReportSupabase(report: VehicleReport): Promise<void> {
  const supabase = createServerClient();
  const dbStatus = resolveReportWorkflowDbStatus({
    paymentStatus: report.status,
    workflowStatus: report.workflowStatus,
  });
  const { error } = await supabase
    .from("reports")
    .upsert(reportToRow(report, dbStatus));
  if (error) throw new Error(error.message);
}

export async function getReportSupabase(id: string): Promise<VehicleReport | null> {
  if (!/^[a-zA-Z0-9_-]+$/.test(id)) return null;
  const supabase = createServerClient();
  const { data, error } = await supabase
    .from("reports")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) return null;
  return rowToReport(data as ReportRow);
}

export async function updateReportSupabase(
  id: string,
  patch: Partial<VehicleReport> & {
    workflowStatus?: string;
    ravin_payload?: unknown;
    customer_email?: string | null;
    customer_phone?: string | null;
    owner_phone?: string | null;
  },
): Promise<VehicleReport | null> {
  const supabase = createServerClient();
  const { data: existingRow, error: loadError } = await supabase
    .from("reports")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (loadError) throw new Error(loadError.message);
  if (!existingRow) return null;

  const report = rowToReport(existingRow as ReportRow);
  const updated: VehicleReport = {
    ...report,
    ...patch,
    workflowStatus:
      patch.workflowStatus?.trim() ??
      report.workflowStatus ??
      null,
  };

  const dbStatus = resolveReportWorkflowDbStatus({
    paymentStatus: updated.status,
    workflowStatus: updated.workflowStatus,
    existingDbStatus: String((existingRow as ReportRow).status ?? ""),
    patchWorkflowStatus: patch.workflowStatus ?? null,
  });
  updated.workflowStatus = dbStatus;

  const row: Record<string, unknown> = {
    ...reportToRow(updated, dbStatus),
    updated_at: new Date().toISOString(),
  };

  if (patch.ravin_payload !== undefined) row.ravin_payload = patch.ravin_payload;
  if (patch.customer_email !== undefined) row.customer_email = patch.customer_email;
  if (patch.customer_phone !== undefined) row.customer_phone = patch.customer_phone;
  if (patch.owner_phone !== undefined) row.owner_phone = patch.owner_phone;
  if (patch.customerEmail !== undefined) row.customer_email = patch.customerEmail;
  if (patch.customerPhone !== undefined) row.customer_phone = patch.customerPhone;
  if (patch.ownerPhone !== undefined) row.owner_phone = patch.ownerPhone;

  const { error } = await supabase.from("reports").update(row).eq("id", id);
  if (error) throw new Error(error.message);
  return getReportSupabase(id);
}

export async function updateReportWorkflowStatus(
  id: string,
  workflowStatus: string,
): Promise<void> {
  const supabase = createServerClient();
  const { error } = await supabase
    .from("reports")
    .update({ status: workflowStatus, updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) throw new Error(error.message);
}

export async function listReportIdsByWorkflowStatus(
  status: string,
  limit = 40,
): Promise<string[]> {
  const supabase = createServerClient();
  const { data, error } = await supabase
    .from("reports")
    .select("id")
    .eq("status", status)
    .order("updated_at", { ascending: true })
    .limit(limit);

  if (error) throw new Error(error.message);
  return (data ?? []).map((row) => String((row as { id: string }).id));
}

/** Reports awaiting the completion email backup (~5 min after AI assessment completes). */
export async function listReportIdsForDamageFollowUp(
  limit = 80,
): Promise<string[]> {
  const supabase = createServerClient();
  const { data, error } = await supabase
    .from("reports")
    .select("id, history_data, status, updated_at")
    .in("status", ["complete", "processing_ravin", "paid"])
    .order("updated_at", { ascending: true })
    .limit(limit);

  if (error) throw new Error(error.message);

  const { AI_DAMAGE_FOLLOW_UP_EMAIL_MINUTES } = await import(
    "./damage-processing-copy"
  );

  const cutoffMs = Date.now();
  const ids: string[] = [];

  for (const row of data ?? []) {
    const history = (row as { history_data: VehicleReport | null }).history_data;
    if (!history) continue;
    if (history.damageFollowUpEmailSentAt) continue;
    const rowStatus = String((row as { status?: string }).status ?? "");
    const historyWorkflow = String(history.workflowStatus ?? "").trim();
    const readyForEmail =
      Boolean(history.damage) ||
      rowStatus === "complete" ||
      historyWorkflow === "complete" ||
      Boolean(history.lavContext?.inspectionType === "digital");
    if (!readyForEmail) continue;

    const rowUpdatedAt = String(
      (row as { updated_at?: string }).updated_at ?? "",
    );
    const completedIso =
      history.damageAnalysisCompletedAt?.trim() || rowUpdatedAt;
    const completedMs = Date.parse(completedIso);
    if (!Number.isFinite(completedMs)) continue;

    const elapsedMin = (cutoffMs - completedMs) / 60_000;
    if (elapsedMin >= AI_DAMAGE_FOLLOW_UP_EMAIL_MINUTES) {
      ids.push(String((row as { id: string }).id));
    }
  }

  return ids;
}

export async function countRavinWebhookEventsForReport(
  reportId: string,
): Promise<number> {
  const supabase = createServerClient();
  const { count, error } = await supabase
    .from("ravin_webhook_events")
    .select("id", { count: "exact", head: true })
    .eq("report_id", reportId);

  if (error) throw new Error(error.message);
  return count ?? 0;
}

export async function saveRavinWebhookEvent(input: {
  reportId?: string | null;
  inspectionId?: string | null;
  invitationId?: string | null;
  payload: unknown;
}): Promise<void> {
  const supabase = createServerClient();
  const { error } = await supabase.from("ravin_webhook_events").insert({
    report_id: input.reportId ?? null,
    inspection_id: input.inspectionId ?? null,
    invitation_id: input.invitationId ?? null,
    payload: input.payload,
  });
  if (error) throw new Error(error.message);
}
