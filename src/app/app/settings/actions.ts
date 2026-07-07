"use server";

import { revalidatePath } from "next/cache";
import { requireOwner } from "@/lib/auth";
import { orgProfileSchema, logoUrlSchema, whatsappSettingsSchema, whatsappCredentialsSchema, billingPreferencesSchema } from "@/lib/validators/settings";
import { updateOrganization } from "@/data/organizations";
import { encrypt } from "@/lib/crypto";
import { checkRateLimit } from "@/lib/rate-limit";

export type ActionState = { error: string | null; message?: string };

export async function updateOrgProfileAction(input: unknown): Promise<ActionState> {
  const ctx = await requireOwner();
  const rl = await checkRateLimit("update_org_profile");
  if (!rl.ok) return { error: rl.error };
  const parsed = orgProfileSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please check the form." };
  }
  try {
    await updateOrganization(ctx.orgId, {
      name: parsed.data.name,
      city: parsed.data.city,
      is_public_page_enabled: parsed.data.isPublicPageEnabled,
    });
    revalidatePath("/app/settings");
    revalidatePath("/app");
    revalidatePath(`/isp/${ctx.org.slug}`);
    return { error: null, message: "Organization profile saved" };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not save profile." };
  }
}

export async function updateLogoAction(logoUrl: string): Promise<ActionState> {
  const ctx = await requireOwner();
  const rl = await checkRateLimit("update_logo");
  if (!rl.ok) return { error: rl.error };
  const parsed = logoUrlSchema.safeParse(logoUrl);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid logo URL." };
  try {
    await updateOrganization(ctx.orgId, { logo_url: parsed.data });
    revalidatePath("/app/settings");
    return { error: null, message: "Logo updated" };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not save logo." };
  }
}

export async function updateWhatsappSettingsAction(input: unknown): Promise<ActionState> {
  const ctx = await requireOwner();
  const rl = await checkRateLimit("update_whatsapp_settings");
  if (!rl.ok) return { error: rl.error };
  const parsed = whatsappSettingsSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please check the form." };
  }
  try {
    await updateOrganization(ctx.orgId, {
      whatsapp_sender_name: parsed.data.whatsappSenderName ?? null,
      whatsapp_number: parsed.data.whatsappNumber ?? null,
    });
    revalidatePath("/app/settings");
    return { error: null, message: "WhatsApp settings saved" };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not save WhatsApp settings." };
  }
}

export async function updateWhatsappCredentialsAction(input: unknown): Promise<ActionState> {
  const ctx = await requireOwner();
  const rl = await checkRateLimit("update_whatsapp_credentials");
  if (!rl.ok) return { error: rl.error };
  const parsed = whatsappCredentialsSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please check the form." };
  }
  try {
    await updateOrganization(ctx.orgId, {
      whatsapp_token_encrypted: encrypt(parsed.data.whatsappToken),
      whatsapp_phone_number_id: parsed.data.whatsappPhoneNumberId,
    });
    revalidatePath("/app/settings");
    return { error: null, message: "WhatsApp Cloud API credentials saved" };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not save WhatsApp credentials." };
  }
}

export async function runRemindersNowAction(): Promise<ActionState> {
  const ctx = await requireOwner();
  // Tightest limit in this file: this fans out to a real WhatsApp send for
  // every due/overdue client in the org, so it must not be spammable.
  const rl = await checkRateLimit("run_reminders_now", { max: 3, windowSeconds: 300 });
  if (!rl.ok) return { error: rl.error };
  const secret = process.env.CRON_SECRET;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!secret || !supabaseUrl) {
    return { error: "CRON_SECRET or NEXT_PUBLIC_SUPABASE_URL is not configured on the server." };
  }

  try {
    const res = await fetch(`${supabaseUrl}/functions/v1/payment-reminders`, {
      method: "POST",
      headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" },
      body: JSON.stringify({ orgId: ctx.orgId }),
    });
    const data = await res.json();
    if (!res.ok) {
      return { error: data?.error ?? "Could not run reminders." };
    }
    const affected = data.orgsAffected ?? 0;
    revalidatePath("/app/clients");
    revalidatePath("/app");
    return {
      error: null,
      message: affected > 0 ? "Reminders sent for clients due or overdue today" : "No clients need a reminder today",
    };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not reach the reminders function." };
  }
}

export async function updateBillingPreferencesAction(input: unknown): Promise<ActionState> {
  const ctx = await requireOwner();
  const rl = await checkRateLimit("update_billing_preferences");
  if (!rl.ok) return { error: rl.error };
  const parsed = billingPreferencesSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please check the form." };
  }
  try {
    await updateOrganization(ctx.orgId, {
      default_due_day: parsed.data.defaultDueDay,
      auto_suspend_after_days: parsed.data.autoSuspendAfterDays,
      send_payment_thankyou: parsed.data.sendPaymentThankyou,
      auto_reconnect_on_payment: parsed.data.autoReconnectOnPayment,
    });
    revalidatePath("/app/settings");
    return { error: null, message: "Billing preferences saved" };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not save billing preferences." };
  }
}
