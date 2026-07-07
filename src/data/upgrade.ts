import { createClient as createSupabaseClient } from "@/lib/supabase/server";
import type { Tables, TablesInsert } from "@/lib/database.types";

export type UpgradeRequest = Tables<"upgrade_requests">;

export async function listUpgradeRequestsForOrg(orgId: string): Promise<UpgradeRequest[]> {
  const supabase = await createSupabaseClient();
  const { data, error } = await supabase
    .from("upgrade_requests")
    .select("*")
    .eq("org_id", orgId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data;
}

export async function createUpgradeRequest(
  orgId: string,
  input: Omit<TablesInsert<"upgrade_requests">, "org_id" | "id" | "created_at" | "status">,
): Promise<UpgradeRequest> {
  const supabase = await createSupabaseClient();
  const { data, error } = await supabase
    .from("upgrade_requests")
    .insert({ ...input, org_id: orgId })
    .select()
    .single();
  if (error) throw error;
  return data;
}
