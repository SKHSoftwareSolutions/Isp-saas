// Daily, 10:00 PKT. Scans invoice_balances for every org's whole client base
// and queues the right template per the Phase 8 schedule: due_soon 3 days
// before due_date, overdue_gentle 1 day after, overdue_firm 7 days after.
// reminder_log's unique (invoice_id, template, sent_on_date) constraint is
// the idempotency guard — a duplicate insert (23505) means it already went
// out today, so this function is safe to re-run or retry.
//
// Optional JSON body { orgId } scopes the run to one org — this is what the
// "Run reminders now" button in Settings sends, so one owner's manual
// trigger can't fire reminders for every tenant on the platform.

import { adminClient, requireCronSecret, pktDateString, formatPKR } from "../_shared/cron.ts";
import { sendWhatsAppTemplate } from "../_shared/whatsapp.ts";
import { logger } from "../_shared/logger.ts";

function daysFromToday(dueDate: string, today: string): number {
  return Math.round((new Date(dueDate).getTime() - new Date(today).getTime()) / 86_400_000);
}

Deno.serve(async (req) => {
  const unauthorized = requireCronSecret(req);
  if (unauthorized) return unauthorized;

  let orgId: string | undefined;
  try {
    const body = await req.json();
    orgId = typeof body?.orgId === "string" ? body.orgId : undefined;
  } catch {
    // no body (or not JSON) — run for every org, as the scheduled cron call does
  }

  const supabase = adminClient();
  const encryptionKey = Deno.env.get("ENCRYPTION_KEY")!;
  const today = pktDateString();

  let query = supabase.from("invoice_balances").select("invoice_id, org_id, client_id, balance_paisa, due_date");
  if (orgId) query = query.eq("org_id", orgId);
  const { data: invoices, error } = await query;
  if (error) {
    logger.error("payment_reminders_query_failed", { message: error.message, orgId });
    return new Response(error.message, { status: 500 });
  }

  const affectedOrgs = new Map<string, number>();

  for (const inv of invoices ?? []) {
    if (!inv.balance_paisa || inv.balance_paisa <= 0 || !inv.due_date || !inv.invoice_id || !inv.org_id || !inv.client_id) {
      continue;
    }

    const diff = daysFromToday(inv.due_date, today);
    let template: string | null = null;
    if (diff === 3) template = "due_soon";
    else if (diff === -1) template = "overdue_gentle";
    else if (diff === -7) template = "overdue_firm";
    if (!template) continue;

    const { error: guardErr } = await supabase
      .from("reminder_log")
      .insert({ org_id: inv.org_id, invoice_id: inv.invoice_id, template, sent_on_date: today });
    if (guardErr) continue; // 23505 = already sent today; any other error, skip and move on

    const [{ data: org }, { data: client }] = await Promise.all([
      supabase
        .from("organizations")
        .select("id, name, whatsapp_token_encrypted, whatsapp_phone_number_id")
        .eq("id", inv.org_id)
        .single(),
      supabase.from("clients").select("id, name, phone").eq("id", inv.client_id).single(),
    ]);
    if (!org || !client) continue;

    await sendWhatsAppTemplate(supabase, encryptionKey, org, client, template, {
      firstName: client.name.split(" ")[0],
      orgName: org.name,
      amount: formatPKR(inv.balance_paisa),
      dueDate: new Date(inv.due_date).toLocaleDateString("en-GB", { day: "numeric", month: "short" }),
    });

    affectedOrgs.set(inv.org_id, (affectedOrgs.get(inv.org_id) ?? 0) + 1);
  }

  for (const [orgId, count] of affectedOrgs) {
    await supabase
      .from("activity")
      .insert({ org_id: orgId, type: "remind", message: `${count} payment reminder${count === 1 ? "" : "s"} sent via WhatsApp` });
  }

  const totalReminders = Array.from(affectedOrgs.values()).reduce((sum, n) => sum + n, 0);
  logger.info("payment_reminders_summary", {
    date: today,
    scopedOrgId: orgId ?? null,
    orgsAffected: affectedOrgs.size,
    totalReminders,
  });

  return Response.json({ date: today, orgsAffected: affectedOrgs.size });
});
