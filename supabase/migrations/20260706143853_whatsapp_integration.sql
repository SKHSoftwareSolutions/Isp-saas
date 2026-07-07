-- Real outbound WhatsApp: encrypted API credentials on organizations, and the
-- columns needed to track delivery status / inbound replies on messages.

alter table public.organizations
  add column whatsapp_token_encrypted text,
  add column whatsapp_phone_number_id text;

alter table public.messages
  add column wa_message_id text,
  add column template text;

create index if not exists messages_wa_message_id_idx on public.messages (wa_message_id);
