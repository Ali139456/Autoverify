/** Values stored in Supabase `reports.status` (not payment pending). */
export const REPORT_WORKFLOW_DB_STATUSES = new Set([
  "pending_payment",
  "paid",
  "history_ready",
  "awaiting_inspection",
  "processing_ravin",
  "complete",
]);

export function isReportWorkflowDbStatus(value: string): boolean {
  return REPORT_WORKFLOW_DB_STATUSES.has(value);
}

export function resolveReportWorkflowDbStatus(input: {
  paymentStatus: "paid" | "pending_payment";
  workflowStatus?: string | null;
  existingDbStatus?: string | null;
  patchWorkflowStatus?: string | null;
}): string {
  const patch = input.patchWorkflowStatus?.trim();
  if (patch) return patch;

  const existing = input.existingDbStatus?.trim();
  if (existing && isReportWorkflowDbStatus(existing) && existing !== "pending_payment") {
    return existing;
  }

  const fromHistory = input.workflowStatus?.trim();
  if (fromHistory && isReportWorkflowDbStatus(fromHistory)) {
    return fromHistory;
  }

  return input.paymentStatus === "pending_payment" ? "pending_payment" : "paid";
}