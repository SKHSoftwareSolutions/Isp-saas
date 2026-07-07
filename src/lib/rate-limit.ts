import { createClient } from "@/lib/supabase/server";

/**
 * Per-user mutation rate limit, enforced in Postgres (rate_limit_hits +
 * check_rate_limit()) rather than in-process, so it holds across server
 * instances/cold starts. Call at the top of a mutation action, right after
 * the require*() auth check — actions already return `{ error }` on failure,
 * so this returns the same shape instead of throwing.
 */
export async function checkRateLimit(
  action: string,
  opts?: { max?: number; windowSeconds?: number },
): Promise<{ ok: true } | { ok: false; error: string }> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("check_rate_limit", {
    p_action: action,
    p_max: opts?.max ?? 30,
    p_window_seconds: opts?.windowSeconds ?? 60,
  });
  if (error) {
    return { ok: false, error: "Too many requests — please wait a moment and try again." };
  }
  return { ok: true };
}
