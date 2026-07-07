import { redirect } from "next/navigation";
import { getAuthUser } from "@/lib/auth";
import { isSuperadminEmail } from "@/lib/superadmin-allowlist";
import { logger } from "@/lib/logger";

export { isSuperadminEmail };

/** Server-only. Redirects to /login (or /app if logged in but not allowlisted) if the current user isn't a superadmin. */
export async function requireSuperadmin() {
  const user = await getAuthUser();
  if (!user) redirect("/login");
  if (!isSuperadminEmail(user.email)) {
    logger.warn("superadmin_access_denied", { email: user.email, userId: user.id });
    redirect("/app");
  }
  return user;
}
