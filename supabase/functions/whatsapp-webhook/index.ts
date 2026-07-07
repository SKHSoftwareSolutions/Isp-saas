// WhatsApp Cloud API webhook: verify-token challenge (GET) + signed delivery
// statuses and inbound replies (POST), ingested into public.messages with the
// service-role client so the client-detail chat shows real two-way
// conversations. See docs/whatsapp-setup.md for how to point Meta at this URL.

import { createClient } from "@supabase/supabase-js";
import { logger } from "../_shared/logger.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const VERIFY_TOKEN = Deno.env.get("WHATSAPP_VERIFY_TOKEN");
const APP_SECRET = Deno.env.get("WHATSAPP_APP_SECRET");

function toHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function verifySignature(rawBody: string, header: string | null): Promise<boolean> {
  if (!APP_SECRET) return true; // no app secret configured yet (dev) — skip verification
  if (!header?.startsWith("sha256=")) return false;
  const expected = header.slice("sha256=".length);
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(APP_SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(rawBody));
  return timingSafeEqual(toHex(sig), expected);
}

Deno.serve(async (req) => {
  const url = new URL(req.url);

  if (req.method === "GET") {
    const mode = url.searchParams.get("hub.mode");
    const token = url.searchParams.get("hub.verify_token");
    const challenge = url.searchParams.get("hub.challenge");
    if (mode === "subscribe" && token && VERIFY_TOKEN && token === VERIFY_TOKEN) {
      return new Response(challenge ?? "", { status: 200 });
    }
    return new Response("Forbidden", { status: 403 });
  }

  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  const rawBody = await req.text();
  const signatureOk = await verifySignature(rawBody, req.headers.get("x-hub-signature-256"));
  if (!signatureOk) {
    logger.warn("whatsapp_webhook_invalid_signature", { hasAppSecret: !!APP_SECRET });
    return new Response("Invalid signature", { status: 401 });
  }

  const payload = JSON.parse(rawBody);
  const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);
  let statusUpdates = 0;
  let inboundMessages = 0;

  for (const entry of payload.entry ?? []) {
    for (const change of entry.changes ?? []) {
      const value = change.value ?? {};

      // Delivery/read status updates for messages we sent.
      for (const status of value.statuses ?? []) {
        if (status.id && status.status) {
          await supabase.from("messages").update({ status: status.status }).eq("wa_message_id", status.id);
          statusUpdates++;
        }
      }

      // Inbound replies from clients.
      const phoneNumberId = value.metadata?.phone_number_id;
      for (const msg of value.messages ?? []) {
        const from: string | undefined = msg.from;
        const text: string = msg.text?.body ?? "";
        if (!from || !phoneNumberId) continue;

        const { data: org } = await supabase
          .from("organizations")
          .select("id")
          .eq("whatsapp_phone_number_id", phoneNumberId)
          .maybeSingle();
        if (!org) continue;

        // Compare digits-only so "0300-9998877" in the DB matches WhatsApp's
        // plain-digits "923009998877" regardless of dashes/spaces.
        const last10 = from.replace(/\D/g, "").slice(-10);
        const { data: orgClients } = await supabase.from("clients").select("id, phone").eq("org_id", org.id);
        const client = (orgClients ?? []).find((c) => c.phone.replace(/\D/g, "").endsWith(last10));
        if (!client) continue;

        await supabase.from("messages").insert({
          org_id: org.id,
          client_id: client.id,
          direction: "inbound",
          body: text,
          status: "delivered",
        });
        inboundMessages++;
      }
    }
  }

  logger.info("whatsapp_webhook_summary", { statusUpdates, inboundMessages });

  return new Response("OK", { status: 200 });
});
