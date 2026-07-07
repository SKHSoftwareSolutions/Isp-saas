// Daily, 11:00 PKT. Finds orgs that crossed a lifecycle milestone in the
// last day (created = welcome, 3 days left on trial, trial just expired, or
// just upgraded) and emails the owner once per milestone —
// lifecycle_emails_sent is the idempotency guard, same pattern as
// reminder_log.

import { adminClient, requireCronSecret } from "../_shared/cron.ts";
import { sendLifecycleEmail } from "../_shared/resend.ts";
import { logger } from "../_shared/logger.ts";

const FROM_ADDRESS = Deno.env.get("LIFECYCLE_EMAIL_FROM") ?? "Rabta <onboarding@resend.dev>";

type Org = {
  id: string;
  name: string;
  created_at: string;
  trial_ends_at: string;
  plan: string | null;
  upgraded_at: string | null;
};

async function ownerEmail(supabase: ReturnType<typeof adminClient>, orgId: string): Promise<{ email: string; name: string } | null> {
  const { data: member } = await supabase.from("org_members").select("user_id").eq("org_id", orgId).eq("role", "owner").maybeSingle();
  if (!member) return null;
  const { data } = await supabase.auth.admin.getUserById(member.user_id);
  if (!data.user?.email) return null;
  const name = typeof data.user.user_metadata?.full_name === "string" ? data.user.user_metadata.full_name.split(" ")[0] : "there";
  return { email: data.user.email, name };
}

async function alreadySent(supabase: ReturnType<typeof adminClient>, orgId: string, type: string, detail = ""): Promise<boolean> {
  const { data } = await supabase
    .from("lifecycle_emails_sent")
    .select("id")
    .eq("org_id", orgId)
    .eq("email_type", type)
    .eq("detail", detail)
    .maybeSingle();
  return !!data;
}

async function markSent(supabase: ReturnType<typeof adminClient>, orgId: string, type: string, detail = "") {
  await supabase.from("lifecycle_emails_sent").insert({ org_id: orgId, email_type: type, detail });
}

Deno.serve(async (req) => {
  const unauthorized = requireCronSecret(req);
  if (unauthorized) return unauthorized;

  const apiKey = Deno.env.get("RESEND_API_KEY");
  if (!apiKey) return new Response("RESEND_API_KEY not configured", { status: 500 });

  const supabase = adminClient();
  const now = new Date();
  const dayAgo = new Date(now.getTime() - 25 * 60 * 60 * 1000).toISOString();
  const in3Days = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  const { data: orgs, error } = await supabase
    .from("organizations")
    .select("id, name, created_at, trial_ends_at, plan, upgraded_at");
  if (error) {
    logger.error("lifecycle_emails_query_failed", { message: error.message });
    return new Response(error.message, { status: 500 });
  }

  const sent = { welcome: 0, trial_3_days_left: 0, trial_expired: 0, upgraded: 0 };
  const failed: string[] = [];

  for (const org of (orgs ?? []) as Org[]) {
    // 1. Welcome — created in the last day.
    if (org.created_at >= dayAgo && !(await alreadySent(supabase, org.id, "welcome"))) {
      const owner = await ownerEmail(supabase, org.id);
      if (owner) {
        const result = await sendLifecycleEmail(
          apiKey,
          FROM_ADDRESS,
          owner.email,
          `Welcome to Rabta, ${org.name}!`,
          `<p>Hi ${owner.name},</p><p>Welcome to Rabta! Your 14-day free trial has started for <b>${org.name}</b> — add your first client to get going.</p><p>— The Rabta team</p>`,
        );
        if (result.ok) { await markSent(supabase, org.id, "welcome"); sent.welcome++; } else failed.push(`welcome:${org.id}:${result.error}`);
      }
    }

    // 2. Trial ending in 3 days — only while still on trial (plan is null).
    if (
      !org.plan &&
      org.trial_ends_at.slice(0, 10) === in3Days &&
      !(await alreadySent(supabase, org.id, "trial_3_days_left"))
    ) {
      const owner = await ownerEmail(supabase, org.id);
      if (owner) {
        const result = await sendLifecycleEmail(
          apiKey,
          FROM_ADDRESS,
          owner.email,
          "Your Rabta trial ends in 3 days",
          `<p>Hi ${owner.name},</p><p>Your Rabta trial for <b>${org.name}</b> ends in 3 days. Upgrade any time from Settings → Billing plan to keep full access without interruption.</p><p>— The Rabta team</p>`,
        );
        if (result.ok) { await markSent(supabase, org.id, "trial_3_days_left"); sent.trial_3_days_left++; } else failed.push(`trial_3_days_left:${org.id}:${result.error}`);
      }
    }

    // 3. Trial just expired — still on trial (plan null) and trial_ends_at was in the last day.
    if (!org.plan && org.trial_ends_at >= dayAgo && org.trial_ends_at <= now.toISOString() && !(await alreadySent(supabase, org.id, "trial_expired"))) {
      const owner = await ownerEmail(supabase, org.id);
      if (owner) {
        const result = await sendLifecycleEmail(
          apiKey,
          FROM_ADDRESS,
          owner.email,
          "Your Rabta trial has ended",
          `<p>Hi ${owner.name},</p><p>Your Rabta trial for <b>${org.name}</b> has ended. You can still view your data and record payments, but adding new clients or staff is paused until you upgrade.</p><p>— The Rabta team</p>`,
        );
        if (result.ok) { await markSent(supabase, org.id, "trial_expired"); sent.trial_expired++; } else failed.push(`trial_expired:${org.id}:${result.error}`);
      }
    }

    // 4. Just upgraded.
    if (org.plan && org.upgraded_at && org.upgraded_at >= dayAgo && !(await alreadySent(supabase, org.id, "upgraded", org.plan))) {
      const owner = await ownerEmail(supabase, org.id);
      if (owner) {
        const planLabel = org.plan === "pro" ? "Pro" : "Basic";
        const result = await sendLifecycleEmail(
          apiKey,
          FROM_ADDRESS,
          owner.email,
          `You're now on the ${planLabel} plan`,
          `<p>Hi ${owner.name},</p><p><b>${org.name}</b> is now on the ${planLabel} plan. Thanks for upgrading!</p><p>— The Rabta team</p>`,
        );
        if (result.ok) { await markSent(supabase, org.id, "upgraded", org.plan); sent.upgraded++; } else failed.push(`upgraded:${org.id}:${result.error}`);
      }
    }
  }

  logger.info("lifecycle_emails_summary", { ...sent, failedCount: failed.length });
  if (failed.length > 0) logger.warn("lifecycle_emails_failures", { failed });

  return Response.json({ sent, failed: failed.length });
});
