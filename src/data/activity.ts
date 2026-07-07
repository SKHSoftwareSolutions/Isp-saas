import { createClient as createSupabaseClient } from "@/lib/supabase/server";
import type { Tables } from "@/lib/database.types";

export type ActivityEntry = Tables<"activity">;
export type ActivityType = ActivityEntry["type"];

export async function listRecentActivity(limit = 20): Promise<ActivityEntry[]> {
  const supabase = await createSupabaseClient();
  const { data, error } = await supabase
    .from("activity")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data;
}

export async function logActivity(orgId: string, type: ActivityType, message: string): Promise<ActivityEntry> {
  const supabase = await createSupabaseClient();
  const { data, error } = await supabase
    .from("activity")
    .insert({ org_id: orgId, type, message })
    .select()
    .single();
  if (error) throw error;
  return data;
}
