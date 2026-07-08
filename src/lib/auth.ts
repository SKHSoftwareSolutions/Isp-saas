import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSuperadminEmail } from "@/lib/superadmin-allowlist";

export type OrgRole = "owner" | "staff";

export type PlanStatus = "trial" | "trial_expired" | "basic" | "pro";

export const IMPERSONATION_COOKIE = "rabta_impersonate_org_id";

export type SessionOrgContext = {
  user: { id: string; email: string | null; fullName: string | null };
  orgId: string;
  role: OrgRole;
  org: {
    id: string;
    name: string;
    slug: string;
    city: string;
    phone: string;
    trial_ends_at: string;
    plan: string | null;
    suspended: boolean;
    suspended_reason: string | null;
  };
  planStatus: PlanStatus;
  trialDaysRemaining: number | null;
  impersonating: boolean;
};

/** Mirrors org_plan_status() in 20260707101707_plan_enforcement.sql — kept in sync there. */
function computePlanStatus(plan: string | null, trialEndsAt: string): PlanStatus {
  if (plan === "basic" || plan === "pro") return plan;
  return new Date(trialEndsAt) > new Date() ? "trial" : "trial_expired";
}

/** Server-only. Returns null if the request has no authenticated user or org membership. */
export async function getSessionOrgContext(): Promise<SessionOrgContext | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const fullName =
    typeof user.user_metadata?.full_name === "string" ? user.user_metadata.full_name : null;

  // Superadmin impersonation: re-verify the allowlist here too (not just at
  // the entry point that set the cookie) so a since-revoked superadmin can't
  // keep an old impersonation cookie working. Reads via service-role,
  // deliberately bypassing RLS/org_members for the target org — see the
  // comment on createAdminClient().
  const impersonateOrgId = (await cookies()).get(IMPERSONATION_COOKIE)?.value;
  if (impersonateOrgId && isSuperadminEmail(user.email)) {
    const admin = createAdminClient();
    const { data: org } = await admin
      .from("organizations")
      .select("id, name, slug, city, phone, trial_ends_at, plan, suspended, suspended_reason")
      .eq("id", impersonateOrgId)
      .maybeSingle();

    if (org) {
      const planStatus = computePlanStatus(org.plan, org.trial_ends_at);
      const trialDaysRemaining =
        planStatus === "trial"
          ? Math.max(0, Math.ceil((new Date(org.trial_ends_at).getTime() - Date.now()) / 86_400_000))
          : null;

      return {
        user: { id: user.id, email: user.email ?? null, fullName },
        orgId: org.id,
        role: "owner",
        org,
        planStatus,
        trialDaysRemaining,
        impersonating: true,
      };
    }
  }

  const { data: membership } = await supabase
    .from("org_members")
    .select("org_id, role, organizations(id, name, slug, city, phone, trial_ends_at, plan, suspended, suspended_reason)")
    .eq("user_id", user.id)
    .limit(1)
    .maybeSingle();

  if (!membership || !membership.organizations) return null;

  const planStatus = computePlanStatus(membership.organizations.plan, membership.organizations.trial_ends_at);
  const trialDaysRemaining =
    planStatus === "trial"
      ? Math.max(0, Math.ceil((new Date(membership.organizations.trial_ends_at).getTime() - Date.now()) / 86_400_000))
      : null;

  return {
    user: { id: user.id, email: user.email ?? null, fullName },
    orgId: membership.org_id,
    role: membership.role as OrgRole,
    org: membership.organizations,
    planStatus,
    trialDaysRemaining,
    impersonating: false,
  };
}

/** Server-only. Returns the authenticated user (no org check), or null. */
export async function getAuthUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
}

/** Server-only. Redirects to /login if there's no session at all — does not require an org. */
export async function requireUser() {
  const user = await getAuthUser();
  if (!user) redirect("/login");
  return user;
}

/**
 * Server-only. Redirects to /onboarding if the user is authenticated but has
 * no org yet (e.g. a brand new Google sign-in), or to /login if not
 * authenticated at all.
 */
export async function requireSessionOrgContext(): Promise<SessionOrgContext> {
  const ctx = await getSessionOrgContext();
  if (ctx) {
    // A superadmin impersonating a suspended org still needs to see it (that's
    // the whole point of impersonation-for-support) — only block real members.
    if (ctx.org.suspended && !ctx.impersonating) redirect("/suspended");
    return ctx;
  }

  const user = await getAuthUser();
  if (user) redirect("/onboarding");
  redirect("/login");
}

/** Server-only. Redirects non-owners away from owner-only pages/actions. */
export async function requireOwner(): Promise<SessionOrgContext> {
  const ctx = await requireSessionOrgContext();
  if (ctx.role !== "owner") redirect("/app");
  return ctx;
}
