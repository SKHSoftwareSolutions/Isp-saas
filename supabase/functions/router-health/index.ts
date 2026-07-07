// Every 15 minutes. Reachability-checks every router that has a host + port
// configured, flips is_online (routers.online) on change, and logs each
// transition to activity — this is what powers the sidebar's red Network dot.
// Also retries any unresolved pending_router_actions for routers that are
// now reachable (see _shared/mikrotik.ts for why this only resolves
// real-cert routers — self-signed ones retry from the app's "Sync now"
// instead, which runs over Node and tolerates self-signed certs).

import { adminClient, requireCronSecret } from "../_shared/cron.ts";
import { checkRouterReachable, enableUser, disableUser } from "../_shared/mikrotik.ts";
import { logger } from "../_shared/logger.ts";

Deno.serve(async (req) => {
  const unauthorized = requireCronSecret(req);
  if (unauthorized) return unauthorized;

  const supabase = adminClient();
  const encryptionKey = Deno.env.get("ENCRYPTION_KEY")!;
  const { data: routers, error } = await supabase
    .from("routers")
    .select("id, org_id, name, host, api_port, api_username, api_password_encrypted, online")
    .not("host", "is", null)
    .not("api_port", "is", null);
  if (error) {
    logger.error("router_health_query_failed", { message: error.message });
    return new Response(error.message, { status: 500 });
  }

  let transitions = 0;
  let retried = 0;
  let resolved = 0;

  for (const router of routers ?? []) {
    const reachable = await checkRouterReachable(router.host!, router.api_port!, 3000);
    const now = new Date().toISOString();

    if (reachable !== router.online) {
      await supabase.from("routers").update({ online: reachable, last_sync_at: now }).eq("id", router.id);
      await supabase.from("activity").insert({
        org_id: router.org_id,
        type: reachable ? "new" : "suspend",
        message: `${router.name} is now ${reachable ? "online" : "offline"}`,
      });
      transitions++;
    } else {
      await supabase.from("routers").update({ last_sync_at: now }).eq("id", router.id);
    }

    if (!reachable) continue;

    const { data: pending } = await supabase
      .from("pending_router_actions")
      .select("id, username, action")
      .eq("router_id", router.id)
      .is("resolved_at", null);

    for (const action of pending ?? []) {
      retried++;
      try {
        const conn = {
          host: router.host,
          apiPort: router.api_port,
          apiUsername: router.api_username,
          apiPasswordEncrypted: router.api_password_encrypted,
        };
        if (action.action === "disable") await disableUser(conn, encryptionKey, action.username);
        else await enableUser(conn, encryptionKey, action.username);
        await supabase.from("pending_router_actions").update({ resolved_at: now }).eq("id", action.id);
        resolved++;
      } catch (retryErr) {
        await supabase
          .from("pending_router_actions")
          .update({ last_error: retryErr instanceof Error ? retryErr.message : String(retryErr) })
          .eq("id", action.id);
      }
    }
  }

  logger.info("router_health_summary", { checked: (routers ?? []).length, transitions, retried, resolved });

  return Response.json({ checked: (routers ?? []).length, transitions, retried, resolved });
});
