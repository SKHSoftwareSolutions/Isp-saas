import { createClient as createSupabaseClient } from "@/lib/supabase/server";
import type { Tables } from "@/lib/database.types";

export type Message = Tables<"messages">;
export type MessageDirection = Message["direction"];

export async function listMessagesForClient(clientId: string): Promise<Message[]> {
  const supabase = await createSupabaseClient();
  const { data, error } = await supabase
    .from("messages")
    .select("*")
    .eq("client_id", clientId)
    .order("sent_at", { ascending: true });
  if (error) throw error;
  return data;
}

export async function logMessage(
  orgId: string,
  clientId: string,
  direction: MessageDirection,
  body: string,
  extra?: { template?: string; waMessageId?: string | null; status?: Message["status"] },
): Promise<Message> {
  const supabase = await createSupabaseClient();
  const { data, error } = await supabase
    .from("messages")
    .insert({
      org_id: orgId,
      client_id: clientId,
      direction,
      body,
      template: extra?.template,
      wa_message_id: extra?.waMessageId,
      status: extra?.status,
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}
