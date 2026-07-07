import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";

/**
 * Service-role client. Three documented, audited callers only:
 * - src/data/staff.ts — staff invites need supabase.auth.admin.inviteUserByEmail
 *   (no anon-key equivalent), and listing staff needs to resolve emails from
 *   auth.users. Every caller of src/data/staff.ts is behind requireOwner().
 * - src/lib/auth.ts (superadmin impersonation) — reads a target org's data
 *   for a support session, bypassing RLS/org_members on purpose. Every
 *   caller is behind requireSuperadmin() plus the isSuperadminEmail()
 *   re-check inside getSessionOrgContext() itself.
 * - src/data/superadmin.ts — the /superadmin dashboard legitimately needs to
 *   see every org and every upgrade request across all tenants, which no RLS
 *   policy should ever grant a regular authenticated user. Every caller is
 *   behind requireSuperadmin().
 * Do not add a fourth caller without updating this comment.
 */
export function createAdminClient() {
  return createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
