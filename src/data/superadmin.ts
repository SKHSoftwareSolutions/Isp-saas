import { createAdminClient } from "@/lib/supabase/admin";
import type { Tables } from "@/lib/database.types";

// service-role only — see the comment on createAdminClient(). Every export
// here must only ever be called from a requireSuperadmin()-gated page/action.

export type OrgSummary = Tables<"organizations">;
export type UpgradeRequestWithOrg = Tables<"upgrade_requests"> & { organizations: { name: string } | null };
export type AuditLogEntry = Tables<"superadmin_audit_log"> & { organizations: { name: string } | null };

export type PlatformStats = {
  totalOrgs: number;
  trialActive: number;
  trialExpired: number;
  basic: number;
  pro: number;
  suspended: number;
  mrrPaisa: number;
  newThisWeek: number;
};

export async function listAllOrgs(): Promise<OrgSummary[]> {
  const admin = createAdminClient();
  const { data, error } = await admin.from("organizations").select("*").order("created_at", { ascending: false });
  if (error) throw error;
  return data;
}

/** Per-org client/staff counts, keyed by org id — one pair of grouped queries instead of N+1. */
export async function getOrgCounts(): Promise<Record<string, { clients: number; staff: number }>> {
  const admin = createAdminClient();
  const [{ data: clients }, { data: staff }] = await Promise.all([
    admin.from("clients").select("org_id").is("archived_at", null),
    admin.from("org_members").select("org_id"),
  ]);
  const counts: Record<string, { clients: number; staff: number }> = {};
  for (const row of clients ?? []) {
    counts[row.org_id] ??= { clients: 0, staff: 0 };
    counts[row.org_id].clients++;
  }
  for (const row of staff ?? []) {
    counts[row.org_id] ??= { clients: 0, staff: 0 };
    counts[row.org_id].staff++;
  }
  return counts;
}

export function computePlatformStats(orgs: OrgSummary[]): PlatformStats {
  const now = Date.now();
  const weekAgo = now - 7 * 86_400_000;
  const stats: PlatformStats = {
    totalOrgs: orgs.length,
    trialActive: 0,
    trialExpired: 0,
    basic: 0,
    pro: 0,
    suspended: 0,
    mrrPaisa: 0,
    newThisWeek: 0,
  };
  for (const org of orgs) {
    if (org.suspended) stats.suspended++;
    if (org.plan === "basic") { stats.basic++; stats.mrrPaisa += 200_000; }
    else if (org.plan === "pro") { stats.pro++; stats.mrrPaisa += 500_000; }
    else if (new Date(org.trial_ends_at).getTime() > now) stats.trialActive++;
    else stats.trialExpired++;
    if (new Date(org.created_at).getTime() > weekAgo) stats.newThisWeek++;
  }
  return stats;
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

/** Most recently reviewed requests (approved/rejected), for context/history. */
export async function listRecentReviewedRequests(limit = 10): Promise<UpgradeRequestWithOrg[]> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("upgrade_requests")
    .select("*, organizations(name)")
    .neq("status", "pending")
    .order("reviewed_at", { ascending: false })
    .limit(limit);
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

export async function setOrgSuspended(orgId: string, suspended: boolean, reason: string | null): Promise<void> {
  const admin = createAdminClient();
  const { error } = await admin
    .from("organizations")
    .update({ suspended, suspended_reason: suspended ? reason : null })
    .eq("id", orgId);
  if (error) throw error;
}

export async function writeAuditLog(
  adminEmail: string,
  action: string,
  orgId: string | null,
  detail: string | null,
): Promise<void> {
  const admin = createAdminClient();
  await admin.from("superadmin_audit_log").insert({ admin_email: adminEmail, action, org_id: orgId, detail });
}

export async function listRecentAuditLog(limit = 25): Promise<AuditLogEntry[]> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("superadmin_audit_log")
    .select("*, organizations(name)")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data;
}
