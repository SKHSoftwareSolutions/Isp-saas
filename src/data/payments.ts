import { createClient as createSupabaseClient } from "@/lib/supabase/server";
import type { Tables } from "@/lib/database.types";

export type Payment = Tables<"payments">;
export type PaymentMethod = Payment["method"];

export async function listPaymentsForInvoice(invoiceId: string): Promise<Payment[]> {
  const supabase = await createSupabaseClient();
  const { data, error } = await supabase
    .from("payments")
    .select("*")
    .eq("invoice_id", invoiceId)
    .order("paid_at", { ascending: false });
  if (error) throw error;
  return data;
}

/** All payments in the caller's org paid on/after `sinceIso`, oldest first. */
export async function listPaymentsSince(sinceIso: string): Promise<Payment[]> {
  const supabase = await createSupabaseClient();
  const { data, error } = await supabase
    .from("payments")
    .select("*")
    .gte("paid_at", sinceIso)
    .order("paid_at", { ascending: true });
  if (error) throw error;
  return data;
}

export async function listPaymentsForClient(clientId: string): Promise<Payment[]> {
  const supabase = await createSupabaseClient();
  const { data: invoices, error: invErr } = await supabase.from("invoices").select("id").eq("client_id", clientId);
  if (invErr) throw invErr;
  const ids = (invoices ?? []).map((i) => i.id);
  if (ids.length === 0) return [];

  const { data, error } = await supabase
    .from("payments")
    .select("*")
    .in("invoice_id", ids)
    .order("paid_at", { ascending: false });
  if (error) throw error;
  return data;
}

export async function getPayment(paymentId: string): Promise<Payment | null> {
  const supabase = await createSupabaseClient();
  const { data, error } = await supabase.from("payments").select("*").eq("id", paymentId).maybeSingle();
  if (error) throw error;
  return data;
}

export type RecordPaymentResult = { paymentId: string; reconnected: boolean; clientId: string };

/**
 * Inserts the payment with a per-org receipt number and, if this fully pays
 * the invoice and the org allows it, auto-reconnects a suspended client
 * (record_payment Postgres function — one transaction). `reconnected` tells
 * the caller whether to also notify src/lib/mikrotik.ts's enableUser().
 */
export async function recordPayment(
  orgId: string,
  invoiceId: string,
  amountPaisa: number,
  method: PaymentMethod,
): Promise<RecordPaymentResult> {
  const supabase = await createSupabaseClient();
  const { data, error } = await supabase.rpc("record_payment", {
    p_org_id: orgId,
    p_invoice_id: invoiceId,
    p_amount_paisa: amountPaisa,
    p_method: method,
  });
  if (error) throw error;
  const row = data[0];
  return { paymentId: row.payment_id, reconnected: row.reconnected, clientId: row.client_id };
}
