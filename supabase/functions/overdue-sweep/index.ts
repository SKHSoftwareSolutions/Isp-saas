// Daily, 10:30 PKT. For orgs with auto_suspend_after_days set, suspends any
// active client whose oldest unpaid invoice is more than N days past due,
// calls the (mock) MikroTik interface, and queues a suspension_notice.

import { adminClient, requireCronSecret } from "../_shared/cron.ts";
import { sendWhatsAppTemplate } from "../_shared/whatsapp.ts";
import { disableUser } from "../_shared/mikrotik.ts";
import { logger } from "../_shared/logger.ts";

Deno.serve(async (req) => {
  const unauthorized = requireCronSecret(req);
  if (unauthorized) return unauthorized;

  const supabase = adminClient();
  const encryptionKey = Deno.env.get("ENCRYPTION_KEY")!;

  const { data: orgs, error } = await supabase
    .from("organizations")
    .select("id, name, auto_suspend_after_days, whatsapp_token_encrypted, whatsapp_phone_number_id")
    .not("auto_suspend_after_days", "is", null);
  if (error) {
    logger.error("overdue_sweep_query_failed", { message: error.message });
    return new Response(error.message, { status: 500 });
  }

  let totalSuspended = 0;
  let orgsWithSuspensions = 0;

  for (const org of orgs ?? []) {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - org.auto_suspend_after_days!);
    const cutoffDate = cutoff.toISOString().slice(0, 10);

    const { data: overdueInvoices } = await supabase
      .from("invoice_balances")
      .select("client_id")
      .eq("org_id", org.id)
      .gt("balance_paisa", 0)
      .lt("due_date", cutoffDate);

    const clientIds = Array.from(
      new Set((overdueInvoices ?? []).map((i) => i.client_id).filter((id): id is string => !!id)),
    );
    if (clientIds.length === 0) continue;

    const { data: clients } = await supabase
      .from("clients")
      .select("id, name, phone, username, router_id")
      .in("id", clientIds)
      .eq("status", "active");
    if (!clients || clients.length === 0) continue;

    for (const client of clients) {
      await supabase.from("clients").update({ status: "suspended" }).eq("id", client.id);

      if (client.username && client.router_id) {
        const { data: router } = await supabase
          .from("routers")
          .select("id, host, api_port, api_username, api_password_encrypted")
          .eq("id", client.router_id)
          .maybeSingle();
        if (router) {
          try {
            await disableUser(
              { host: router.host, apiPort: router.api_port, apiUsername: router.api_username, apiPasswordEncrypted: router.api_password_encrypted },
              encryptionKey,
              client.username,
            );
          } catch (routerErr) {
            await supabase.from("pending_router_actions").insert({
              org_id: org.id,
              router_id: router.id,
              client_id: client.id,
              username: client.username,
              action: "disable",
              last_error: routerErr instanceof Error ? routerErr.message : String(routerErr),
            });
          }
        }
      }

      await sendWhatsAppTemplate(supabase, encryptionKey, org, client, "suspension_notice", {
        firstName: client.name.split(" ")[0],
        orgName: org.name,
      });

      totalSuspended++;
    }

    await supabase.from("activity").insert({
      org_id: org.id,
      type: "suspend",
      message: `${clients.length} client${clients.length === 1 ? "" : "s"} auto-suspended for non-payment`,
    });
    orgsWithSuspensions++;
  }

  logger.info("overdue_sweep_summary", { orgsChecked: (orgs ?? []).length, orgsWithSuspensions, totalSuspended });

  return Response.json({ totalSuspended });
});
