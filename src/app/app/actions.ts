"use server";

import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { IMPERSONATION_COOKIE } from "@/lib/auth";
import { logger } from "@/lib/logger";
import { writeAuditLog } from "@/data/superadmin";

export async function logoutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export async function stopImpersonatingAction() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const cookieStore = await cookies();
  const orgId = cookieStore.get(IMPERSONATION_COOKIE)?.value;
  cookieStore.delete(IMPERSONATION_COOKIE);
  if (orgId) await writeAuditLog(user?.email ?? "unknown", "impersonation_stopped", orgId, null);
  logger.info("superadmin_impersonation_stopped", { email: user?.email ?? null, orgId: orgId ?? null });
  redirect("/superadmin");
}
