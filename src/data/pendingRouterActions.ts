import { createClient as createSupabaseClient } from "@/lib/supabase/server";
import type { Tables } from "@/lib/database.types";

export type PendingRouterAction = Tables<"pending_router_actions">;

export async function queuePendingRouterAction(
  orgId: string,
  routerId: string,
  clientId: string,
  username: string,
  action: "disable" | "enable",
  lastError: string,
): Promise<void> {
  const supabase = await createSupabaseClient();
  const { error } = await supabase
    .from("pending_router_actions")
    .insert({ org_id: orgId, router_id: routerId, client_id: clientId, username, action, last_error: lastError });
  if (error) throw error;
}

/** Unresolved queue entries for one client — drives the "pending on router" badge. */
export async function listUnresolvedActionsForClient(clientId: string): Promise<PendingRouterAction[]> {
  const supabase = await createSupabaseClient();
  const { data, error } = await supabase
    .from("pending_router_actions")
    .select("*")
    .eq("client_id", clientId)
    .is("resolved_at", null);
  if (error) throw error;
  return data;
}
