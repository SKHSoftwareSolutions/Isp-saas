import { createClient } from "@supabase/supabase-js";

/** All five scheduled functions and the manual "Run reminders now" button share this one secret. */
export function requireCronSecret(req: Request): Response | null {
  const expected = Deno.env.get("CRON_SECRET");
  const got = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!expected || !got || got !== expected) {
    return new Response("Unauthorized", { status: 401 });
  }
  return null;
}

export function adminClient() {
  return createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
}

/** Pakistan has no DST — UTC+5 year-round. */
export function pktNow(): Date {
  return new Date(Date.now() + 5 * 60 * 60 * 1000);
}

export function pktDateString(): string {
  return pktNow().toISOString().slice(0, 10);
}

export function formatPKR(paisa: number): string {
  const rupees = Math.round(paisa) / 100;
  return `Rs ${rupees.toLocaleString("en-PK")}`;
}
