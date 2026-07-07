import { createClient as createSupabaseClient } from "@/lib/supabase/server";
import type { Tables } from "@/lib/database.types";

export type PublicIspPage = Tables<"public_isp_pages">;
export type PublicIspPackage = Tables<"public_isp_packages">;

/** For /isp/[slug] — respects organizations.is_public_page_enabled (the view already filters it). */
export async function getPublicIspPage(slug: string): Promise<PublicIspPage | null> {
  const supabase = await createSupabaseClient();
  const { data, error } = await supabase.from("public_isp_pages").select("*").eq("slug", slug).maybeSingle();
  if (error) throw error;
  return data;
}

export async function listPublicIspPackages(orgId: string): Promise<PublicIspPackage[]> {
  const supabase = await createSupabaseClient();
  const { data, error } = await supabase.from("public_isp_packages").select("*").eq("org_id", orgId);
  if (error) throw error;
  return data;
}

/** For sitemap.ts. */
export async function listAllPublicIspSlugs(): Promise<string[]> {
  const supabase = await createSupabaseClient();
  const { data, error } = await supabase.from("public_isp_pages").select("slug");
  if (error) throw error;
  return data.map((r) => r.slug!).filter(Boolean);
}
