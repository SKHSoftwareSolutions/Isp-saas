import { createClient as createSupabaseClient } from "@/lib/supabase/server";
import type { Tables, TablesUpdate } from "@/lib/database.types";

export type Organization = Tables<"organizations">;

export async function getOrganization(orgId: string): Promise<Organization | null> {
  const supabase = await createSupabaseClient();
  const { data, error } = await supabase.from("organizations").select("*").eq("id", orgId).maybeSingle();
  if (error) throw error;
  return data;
}

export async function updateOrganization(
  orgId: string,
  input: Omit<TablesUpdate<"organizations">, "id" | "created_at" | "slug" | "next_invoice_number" | "next_receipt_number">,
): Promise<Organization> {
  const supabase = await createSupabaseClient();
  const { data, error } = await supabase.from("organizations").update(input).eq("id", orgId).select().single();
  if (error) throw error;
  return data;
}
