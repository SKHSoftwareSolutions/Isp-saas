import { createClient as createSupabaseClient } from "@/lib/supabase/server";
import { checkRouterReachable } from "@/lib/mikrotik";
import type { Tables, TablesInsert, TablesUpdate } from "@/lib/database.types";

export type Router = Tables<"routers">;

export async function listRouters(): Promise<Router[]> {
  const supabase = await createSupabaseClient();
  const { data, error } = await supabase.from("routers").select("*").order("name");
  if (error) throw error;
  return data;
}

export async function getRouter(routerId: string): Promise<Router | null> {
  const supabase = await createSupabaseClient();
  const { data, error } = await supabase.from("routers").select("*").eq("id", routerId).maybeSingle();
  if (error) throw error;
  return data;
}

export async function createRouter(
  orgId: string,
  input: Omit<TablesInsert<"routers">, "org_id" | "id" | "created_at">,
): Promise<Router> {
  const supabase = await createSupabaseClient();
  const { data, error } = await supabase
    .from("routers")
    .insert({ ...input, org_id: orgId })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateRouterStatus(
  routerId: string,
  online: boolean,
  lastSyncAt?: string,
): Promise<Router> {
  const supabase = await createSupabaseClient();
  const { data, error } = await supabase
    .from("routers")
    .update({ online, ...(lastSyncAt ? { last_sync_at: lastSyncAt } : {}) })
    .eq("id", routerId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateRouter(
  routerId: string,
  input: Omit<TablesUpdate<"routers">, "org_id" | "id" | "created_at" | "online" | "last_sync_at">,
): Promise<Router> {
  const supabase = await createSupabaseClient();
  const { data, error } = await supabase.from("routers").update(input).eq("id", routerId).select().single();
  if (error) throw error;
  return data;
}

/** "Sync now" — a plain TCP reachability check against host:api_port, 3s timeout. */
export async function syncRouter(routerId: string): Promise<Router> {
  const router = await getRouter(routerId);
  if (!router) throw new Error("Router not found");

  const reachable =
    router.host && router.api_port ? await checkRouterReachable(router.host, router.api_port, 3000) : false;

  return updateRouterStatus(routerId, reachable, new Date().toISOString());
}
