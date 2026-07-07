import { createClient as createSupabaseClient } from "@/lib/supabase/server";
import type { Tables, TablesInsert, TablesUpdate } from "@/lib/database.types";

export type Package = Tables<"packages">;

export async function listPackages(includeArchived = false): Promise<Package[]> {
  const supabase = await createSupabaseClient();
  let query = supabase.from("packages").select("*");
  if (!includeArchived) query = query.is("archived_at", null);
  const { data, error } = await query.order("price_paisa");
  if (error) throw error;
  return data;
}

export async function getPackage(packageId: string): Promise<Package | null> {
  const supabase = await createSupabaseClient();
  const { data, error } = await supabase.from("packages").select("*").eq("id", packageId).maybeSingle();
  if (error) throw error;
  return data;
}

export async function createPackage(
  orgId: string,
  input: Omit<TablesInsert<"packages">, "org_id" | "id" | "created_at">,
): Promise<Package> {
  const supabase = await createSupabaseClient();
  const { data, error } = await supabase
    .from("packages")
    .insert({ ...input, org_id: orgId })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updatePackage(
  packageId: string,
  input: Omit<TablesUpdate<"packages">, "org_id" | "id" | "created_at">,
): Promise<Package> {
  const supabase = await createSupabaseClient();
  const { data, error } = await supabase.from("packages").update(input).eq("id", packageId).select().single();
  if (error) throw error;
  return data;
}

/** Deletes the package outright if no client references it, otherwise archives it instead. */
export async function deleteOrArchivePackage(packageId: string): Promise<{ archived: boolean }> {
  const supabase = await createSupabaseClient();
  const { count, error: countErr } = await supabase
    .from("clients")
    .select("id", { count: "exact", head: true })
    .eq("package_id", packageId);
  if (countErr) throw countErr;

  if (count && count > 0) {
    const { error } = await supabase.from("packages").update({ archived_at: new Date().toISOString() }).eq("id", packageId);
    if (error) throw error;
    return { archived: true };
  }

  const { error } = await supabase.from("packages").delete().eq("id", packageId);
  if (error) throw error;
  return { archived: false };
}
