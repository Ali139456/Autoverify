import { readFileSync } from "fs";
import { createClient } from "@supabase/supabase-js";

const envPath = new URL("../.env.local", import.meta.url);
for (const line of readFileSync(envPath, "utf8").split(/\r?\n/)) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith("#")) continue;
  const eq = trimmed.indexOf("=");
  if (eq <= 0) continue;
  const key = trimmed.slice(0, eq).trim();
  let val = trimmed.slice(eq + 1).trim();
  if (
    (val.startsWith('"') && val.endsWith('"')) ||
    (val.startsWith("'") && val.endsWith("'"))
  ) {
    val = val.slice(1, -1);
  }
  process.env[key] = val;
}

const reportId = process.argv[2]?.trim();
if (!reportId) {
  console.error("Usage: node scripts/probe-report.mjs <REPORT_ID>");
  process.exit(1);
}

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
);

const { data: report, error: re } = await supabase
  .from("reports")
  .select(
    "id,status,customer_email,owner_phone,updated_at,history_data,damage_data",
  )
  .eq("id", reportId)
  .maybeSingle();

if (re) {
  console.error("report err", re);
  process.exit(1);
}

const { data: insp, error: ie } = await supabase
  .from("inspections")
  .select("id,status,photos,completed_at,created_at,updated_at")
  .eq("report_id", reportId)
  .order("created_at", { ascending: false })
  .limit(3);

if (ie) {
  console.error("insp err", ie);
  process.exit(1);
}

const hist = report?.history_data ?? {};

console.log(
  JSON.stringify(
    {
      report: {
        id: report?.id,
        rowStatus: report?.status,
        customer_email: report?.customer_email,
        owner_phone: report?.owner_phone,
        updated_at: report?.updated_at,
        tier: hist.tier,
        workflowStatus: hist.workflowStatus,
        damageFollowUpEmailSentAt: hist.damageFollowUpEmailSentAt ?? null,
        damageProcessingStartedAt: hist.damageProcessingStartedAt ?? null,
        damageAnalysisCompletedAt: hist.damageAnalysisCompletedAt ?? null,
        hasDamage: Boolean(report?.damage_data ?? hist.damage),
      },
      inspections: (insp ?? []).map((i) => ({
        id: i.id,
        status: i.status,
        photoCount: Array.isArray(i.photos) ? i.photos.length : 0,
        photoAngles: Array.isArray(i.photos)
          ? i.photos.map((p) => p.angle)
          : [],
        completed_at: i.completed_at,
        created_at: i.created_at,
        updated_at: i.updated_at,
      })),
    },
    null,
    2,
  ),
);