/** One-off: restore reports.status from history_data.workflowStatus. */
import { readFileSync } from "fs";
import { createClient } from "@supabase/supabase-js";

const envPath = new URL("../.env.local", import.meta.url);
for (const line of readFileSync(envPath, "utf8").split(/\r?\n/)) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith("#")) continue;
  const eq = trimmed.indexOf("=");
  if (eq <= 0) continue;
  process.env[trimmed.slice(0, eq).trim()] = trimmed.slice(eq + 1).trim();
}

const reportId = process.argv[2]?.trim();
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
);

let query = supabase
  .from("reports")
  .select("id, status, history_data")
  .in("status", ["paid"]);

if (reportId) query = query.eq("id", reportId);

const { data, error } = await query.limit(reportId ? 1 : 200);
if (error) throw error;

let repaired = 0;
for (const row of data ?? []) {
  const workflow = row.history_data?.workflowStatus?.trim();
  if (!workflow || workflow === row.status) continue;
  if (workflow === "paid") continue;
  const { error: upErr } = await supabase
    .from("reports")
    .update({ status: workflow })
    .eq("id", row.id);
  if (upErr) {
    console.error(row.id, upErr.message);
    continue;
  }
  console.log("repaired", row.id, row.status, "->", workflow);
  repaired += 1;
}

console.log(JSON.stringify({ repaired }, null, 2));