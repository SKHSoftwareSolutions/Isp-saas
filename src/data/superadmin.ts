import { createAdminClient } from "@/lib/supabase/admin";
import type { Tables } from "@/lib/database.types";

// service-role only — see the comment on createAdminClient(). Every export
// here must only ever be called from a requireSuperadmin()-gated page/action.

export type OrgSummary = Tables<"organizations">;
export type UpgradeRequestWithOrg = Tables<"upgrade_requests"> & { organizations: { name: string } | null };

export async function listAllOrgs(): Promise<OrgSummary[]> {
  const admin = createAdminClient();
  const { data, error } = await admin.from("organizations").select("*").order("created_at", { ascending: false });
  if (error) throw error;
  return data;
}

export async function listPendingUpgradeRequests(): Promise<UpgradeRequestWithOrg[]> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("upgrade_requests")
    .select("*, organizations(name)")
    .eq("status", "pending")
    .order("created_at", { ascending: true });
  if (error) throw error;
  return data;
}

export async function getUpgradeRequest(requestId: string): Promise<Tables<"upgrade_requests"> | null> {
  const admin = createAdminClient();
  const { data, error } = await admin.from("upgrade_requests").select("*").eq("id", requestId).maybeSingle();
  if (error) throw error;
  return data;
}

export async function getSignedScreenshotUrl(path: string): Promise<string | null> {
  const admin = createAdminClient();
  const { data, error } = await admin.storage.from("payment-proofs").createSignedUrl(path, 60 * 10);
  if (error) return null;
  return data.signedUrl;
}

export async function reviewUpgradeRequest(
  requestId: string,
  status: "approved" | "rejected",
  reviewerUserId: string,
  reviewerNote: string | null,
): Promise<Tables<"upgrade_requests">> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("upgrade_requests")
    .update({ status, reviewed_at: new Date().toISOString(), reviewed_by: reviewerUserId, reviewer_note: reviewerNote })
    .eq("id", requestId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function setOrgPlan(orgId: string, plan: "basic" | "pro"): Promise<void> {
  const admin = createAdminClient();
  const { error } = await admin.rpc("set_org_plan", { p_org_id: orgId, p_plan: plan });
  if (error) throw error;
}
