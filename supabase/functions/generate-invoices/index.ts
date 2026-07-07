// Monthly on the 1st, 00:30 PKT (scheduled daily as a safety net; no-ops on
// any other day). Calls generate_monthly_invoices() for every org — the
// function itself is idempotent per (client, period), and it already writes
// its own activity-log summary row per org with count > 0.

import { adminClient, requireCronSecret, pktNow } from "../_shared/cron.ts";
import { logger } from "../_shared/logger.ts";

Deno.serve(async (req) => {
  const unauthorized = requireCronSecret(req);
  if (unauthorized) return unauthorized;

  const pkt = pktNow();
  if (pkt.getUTCDate() !== 1) {
    return Response.json({ skipped: true, reason: "not the 1st of the month in PKT" });
  }

  const year = pkt.getUTCFullYear();
  const month = pkt.getUTCMonth() + 1;

  const supabase = adminClient();
  const { data: orgs, error } = await supabase.from("organizations").select("id");
  if (error) {
    logger.error("generate_invoices_query_failed", { message: error.message });
    return new Response(error.message, { status: 500 });
  }

  const results: { orgId: string; count: number }[] = [];
  let failedOrgs = 0;
  for (const org of orgs ?? []) {
    const { data: count, error: rpcErr } = await supabase.rpc("generate_monthly_invoices", {
      p_org_id: org.id,
      p_year: year,
      p_month: month,
    });
    if (rpcErr) {
      logger.error("generate_monthly_invoices_failed", { orgId: org.id, message: rpcErr.message });
      failedOrgs++;
      continue;
    }
    results.push({ orgId: org.id, count: count ?? 0 });
  }

  logger.info("generate_invoices_summary", {
    period: `${year}-${String(month).padStart(2, "0")}`,
    orgsProcessed: results.length,
    orgsFailed: failedOrgs,
    totalInvoices: results.reduce((sum, r) => sum + r.count, 0),
  });

  return Response.json({ period: `${year}-${String(month).padStart(2, "0")}`, results });
});
