import { createAdminClient } from "@/lib/supabase/admin";

// Exception to the rest of src/data's "goes through the RLS-scoped SSR
// client" rule — see src/lib/supabase/admin.ts for why. Only ever call these
// from requireOwner()-gated server actions/pages.

export type StaffMember = {
  userId: string;
  email: string | null;
  role: string;
  createdAt: string;
};

export async function listStaff(orgId: string): Promise<StaffMember[]> {
  const admin = createAdminClient();
  const { data: members, error } = await admin
    .from("org_members")
    .select("user_id, role, created_at")
    .eq("org_id", orgId)
    .order("created_at", { ascending: true });
  if (error) throw error;

  return Promise.all(
    members.map(async (m) => {
      const { data } = await admin.auth.admin.getUserById(m.user_id);
      return {
        userId: m.user_id,
        email: data.user?.email ?? null,
        role: m.role,
        createdAt: m.created_at,
      };
    }),
  );
}

export async function inviteStaffMember(orgId: string, email: string, redirectTo: string): Promise<void> {
  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.inviteUserByEmail(email, { redirectTo });
  if (error || !data.user) {
    throw error ?? new Error("inviteUserByEmail returned no user");
  }

  const { error: insertErr } = await admin
    .from("org_members")
    .insert({ org_id: orgId, user_id: data.user.id, role: "staff" });
  if (insertErr) {
    // Not a single SQL transaction — inviteUserByEmail is a GoTrue Admin API
    // call, not a table write, so it can't be wrapped in the same Postgres
    // function as the insert. Compensate manually: delete the just-created
    // auth user rather than leave an orphaned account with no org, which
    // would otherwise get routed into onboarding and create its own org.
    await admin.auth.admin.deleteUser(data.user.id);
    throw insertErr;
  }
}

export async function removeStaffMember(orgId: string, userId: string): Promise<void> {
  const admin = createAdminClient();
  const { error } = await admin.from("org_members").delete().eq("org_id", orgId).eq("user_id", userId);
  if (error) throw error;
}
