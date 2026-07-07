import type { SupabaseClient } from "@supabase/supabase-js";
import { decrypt } from "./crypto.ts";

const GRAPH_BASE = "https://graph.facebook.com/v21.0";

export type TemplateParams = {
  firstName: string;
  orgName: string;
  amount?: string;
  dueDate?: string;
  remaining?: string;
};

const TEMPLATE_PARAM_ORDER: Record<string, (keyof TemplateParams)[]> = {
  due_soon: ["firstName", "amount", "dueDate"],
  overdue_gentle: ["firstName", "amount", "dueDate"],
  overdue_firm: ["firstName", "amount", "dueDate"],
  payment_received: ["firstName", "amount", "remaining"],
  suspension_notice: ["firstName"],
  reconnection_notice: ["firstName"],
};

// Keep in sync with src/lib/whatsapp-templates.ts.
export function renderTemplate(template: string, params: TemplateParams): string {
  switch (template) {
    case "due_soon":
      return `Reminder: ${params.firstName} sahab, your ${params.orgName} bill of ${params.amount} is due on ${params.dueDate}. Please pay on time to avoid any interruption. Shukriya!`;
    case "overdue_gentle":
      return `${params.firstName} sahab, your bill of ${params.amount} was due on ${params.dueDate} and is still pending. Please clear it at your earliest convenience — ${params.orgName}.`;
    case "overdue_firm":
      return `${params.firstName} sahab, your payment of ${params.amount} (due ${params.dueDate}) is now significantly overdue. Kindly clear your dues soon to avoid a service pause. — ${params.orgName}`;
    case "suspension_notice":
      return `${params.firstName} sahab, your connection has been paused due to non-payment. Please clear your dues to restore service — we're happy to help. — ${params.orgName}`;
    case "reconnection_notice":
      return `Good news ${params.firstName} sahab! Your connection has been restored. Thank you for clearing your dues. — ${params.orgName}`;
    default:
      return "";
  }
}

function normalizePhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("0")) return "92" + digits.slice(1);
  if (digits.startsWith("92")) return digits;
  return digits;
}

type Org = {
  id: string;
  name: string;
  whatsapp_token_encrypted: string | null;
  whatsapp_phone_number_id: string | null;
};
type Client = { id: string; phone: string; name: string };

/** Sends (or dry-runs) a template and writes the message_logs row either way. */
// deno-lint-ignore no-explicit-any
export async function sendWhatsAppTemplate(
  supabase: SupabaseClient<any>,
  encryptionKey: string,
  org: Org,
  client: Client,
  template: string,
  params: TemplateParams,
): Promise<void> {
  const body = renderTemplate(template, params);
  const creds =
    org.whatsapp_token_encrypted && org.whatsapp_phone_number_id
      ? { token: decrypt(org.whatsapp_token_encrypted, encryptionKey), phoneNumberId: org.whatsapp_phone_number_id }
      : null;

  let waMessageId: string | null = null;
  let status = "sent";

  if (!creds) {
    console.log(`[whatsapp:dry-run] ${template}`, JSON.stringify(params));
  } else {
    const orderedParams = (TEMPLATE_PARAM_ORDER[template] ?? []).map((k) => params[k] ?? "");
    try {
      const res = await fetch(`${GRAPH_BASE}/${creds.phoneNumberId}/messages`, {
        method: "POST",
        headers: { Authorization: `Bearer ${creds.token}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: normalizePhone(client.phone),
          type: "template",
          template: {
            name: template,
            language: { code: "en" },
            components: orderedParams.length
              ? [{ type: "body", parameters: orderedParams.map((text) => ({ type: "text", text })) }]
              : [],
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        status = "failed";
      } else {
        waMessageId = data?.messages?.[0]?.id ?? null;
      }
    } catch {
      status = "failed";
    }
  }

  await supabase.from("messages").insert({
    org_id: org.id,
    client_id: client.id,
    direction: "outbound",
    body,
    template,
    wa_message_id: waMessageId,
    status,
  });
}
