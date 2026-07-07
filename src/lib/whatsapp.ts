import { decrypt } from "@/lib/crypto";
import { getOrganization } from "@/data/organizations";
import { getClient } from "@/data/clients";
import { logMessage } from "@/data/messages";
import { renderTemplate, type WhatsAppTemplate, type TemplateParams } from "@/lib/whatsapp-templates";

const GRAPH_API_VERSION = "v21.0";
const GRAPH_BASE = `https://graph.facebook.com/${GRAPH_API_VERSION}`;

export type WhatsAppCreds = { token: string; phoneNumberId: string };
export type SendResult = { ok: boolean; externalId: string | null; dryRun: boolean; error?: string };

function normalizePhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("0")) return "92" + digits.slice(1);
  if (digits.startsWith("92")) return digits;
  return digits;
}

async function sendPayload(creds: WhatsAppCreds | null, payload: unknown, label: string): Promise<SendResult> {
  if (!creds) {
    // DRY_RUN: no org WhatsApp credentials configured yet — log the exact
    // payload so dev/testing never blocks on a real Meta Business account.
    console.log(`[whatsapp:dry-run] ${label}`, JSON.stringify(payload, null, 2));
    return { ok: true, externalId: null, dryRun: true };
  }

  try {
    const res = await fetch(`${GRAPH_BASE}/${creds.phoneNumberId}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${creds.token}`, "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      return {
        ok: false,
        externalId: null,
        dryRun: false,
        error: data?.error?.message ?? `WhatsApp API error (${res.status})`,
      };
    }
    return { ok: true, externalId: data?.messages?.[0]?.id ?? null, dryRun: false };
  } catch (e) {
    return { ok: false, externalId: null, dryRun: false, error: e instanceof Error ? e.message : "Network error" };
  }
}

export async function sendTemplate(
  creds: WhatsAppCreds | null,
  to: string,
  template: string,
  bodyParams: string[],
): Promise<SendResult> {
  const payload = {
    messaging_product: "whatsapp",
    to: normalizePhone(to),
    type: "template",
    template: {
      name: template,
      language: { code: "en" },
      components: bodyParams.length
        ? [{ type: "body", parameters: bodyParams.map((text) => ({ type: "text", text })) }]
        : [],
    },
  };
  return sendPayload(creds, payload, "sendTemplate");
}

export async function sendText(creds: WhatsAppCreds | null, to: string, body: string): Promise<SendResult> {
  const payload = {
    messaging_product: "whatsapp",
    to: normalizePhone(to),
    type: "text",
    text: { body },
  };
  return sendPayload(creds, payload, "sendText");
}

export function credsFromOrg(org: {
  whatsapp_token_encrypted: string | null;
  whatsapp_phone_number_id: string | null;
}): WhatsAppCreds | null {
  if (!org.whatsapp_token_encrypted || !org.whatsapp_phone_number_id) return null;
  return { token: decrypt(org.whatsapp_token_encrypted), phoneNumberId: org.whatsapp_phone_number_id };
}

// The fixed variable order each template is registered with Meta as —
// see docs/whatsapp-setup.md.
const TEMPLATE_PARAM_ORDER: Record<WhatsAppTemplate, (keyof TemplateParams)[]> = {
  due_soon: ["firstName", "amount", "dueDate"],
  overdue_gentle: ["firstName", "amount", "dueDate"],
  overdue_firm: ["firstName", "amount", "dueDate"],
  payment_received: ["firstName", "amount", "remaining"],
  suspension_notice: ["firstName"],
  reconnection_notice: ["firstName"],
};

/**
 * The one function the rest of the app should call: resolves org creds,
 * renders the template, sends it (or dry-runs it), and writes the
 * message_logs row either way.
 */
export async function sendWhatsAppTemplate(
  orgId: string,
  clientId: string,
  template: WhatsAppTemplate,
  params: TemplateParams,
) {
  const [org, client] = await Promise.all([getOrganization(orgId), getClient(clientId)]);
  if (!org || !client) throw new Error("Organization or client not found");

  const creds = credsFromOrg(org);
  const body = renderTemplate(template, params);
  const orderedParams = TEMPLATE_PARAM_ORDER[template].map((key) => params[key] ?? "");
  const result = await sendTemplate(creds, client.phone, template, orderedParams);

  return logMessage(orgId, clientId, "outbound", body, {
    template,
    waMessageId: result.externalId,
    status: result.ok ? "sent" : "failed",
  });
}
