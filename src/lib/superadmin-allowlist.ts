/** No dependencies on src/lib/auth.ts — kept separate to avoid a circular import (auth.ts needs this for impersonation; superadmin.ts needs auth.ts for getAuthUser). */
export function isSuperadminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const allowlist = (process.env.SUPERADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return allowlist.includes(email.toLowerCase());
}
