import { createClient as createSupabaseClient } from "@/lib/supabase/server";
import type { Tables, TablesInsert } from "@/lib/database.types";

export type Invoice = Tables<"invoices">;
export type InvoiceStatus = "paid" | "partial" | "overdue" | "unpaid";

export type InvoiceWithBalance = {
  invoiceId: string;
  orgId: string;
  clientId: string;
  amountPaisa: number;
  paidPaisa: number;
  balancePaisa: number;
  dueDate: string;
  status: InvoiceStatus;
};

function toInvoiceWithBalance(row: Tables<"invoice_balances">): InvoiceWithBalance {
  return {
    invoiceId: row.invoice_id!,
    orgId: row.org_id!,
    clientId: row.client_id!,
    amountPaisa: row.amount_paisa!,
    paidPaisa: row.paid_paisa!,
    balancePaisa: row.balance_paisa!,
    dueDate: row.due_date!,
    status: row.status as InvoiceStatus,
  };
}

export async function listInvoices(): Promise<Invoice[]> {
  const supabase = await createSupabaseClient();
  const { data, error } = await supabase.from("invoices").select("*").order("due_date", { ascending: false });
  if (error) throw error;
  return data;
}

export async function getInvoice(invoiceId: string): Promise<Invoice | null> {
  const supabase = await createSupabaseClient();
  const { data, error } = await supabase.from("invoices").select("*").eq("id", invoiceId).maybeSingle();
  if (error) throw error;
  return data;
}

export async function createInvoice(
  orgId: string,
  input: Omit<TablesInsert<"invoices">, "org_id" | "id" | "created_at">,
): Promise<Invoice> {
  const supabase = await createSupabaseClient();
  const { data, error } = await supabase
    .from("invoices")
    .insert({ ...input, org_id: orgId })
    .select()
    .single();
  if (error) throw error;
  return data;
}

/** Every invoice in the caller's org with its derived balance/status, most overdue first. */
export async function listInvoiceBalances(): Promise<InvoiceWithBalance[]> {
  const supabase = await createSupabaseClient();
  const { data, error } = await supabase
    .from("invoice_balances")
    .select("*")
    .order("due_date", { ascending: true });
  if (error) throw error;
  return data.map(toInvoiceWithBalance);
}

export type InvoiceListFilter = "all" | "paid" | "partial" | "unpaid" | "overdue";

/** Invoice balances filtered by derived status, joined with the client's name for display. */
export async function listInvoiceBalancesWithClient(
  filter: InvoiceListFilter = "all",
): Promise<(InvoiceWithBalance & { clientName: string; packageLabel: string })[]> {
  const supabase = await createSupabaseClient();
  let query = supabase
    .from("invoice_balances")
    .select("*, clients(name, speed_mbps, packages(name))")
    .order("due_date", { ascending: true });

  if (filter !== "all") query = query.eq("status", filter);

  const { data, error } = await query;
  if (error) throw error;

  return data.map((row) => {
    const client = row.clients as { name: string; speed_mbps: number | null; packages: { name: string } | null } | null;
    const packageLabel = client?.packages?.name ?? (client?.speed_mbps ? `${client.speed_mbps} Mbps` : "Custom plan");
    return { ...toInvoiceWithBalance(row), clientName: client?.name ?? "Unknown client", packageLabel };
  });
}

/** All invoices for one client with derived balance/status, most recent first. */
export async function listInvoiceBalancesForClient(clientId: string): Promise<InvoiceWithBalance[]> {
  const supabase = await createSupabaseClient();
  const { data, error } = await supabase
    .from("invoice_balances")
    .select("*")
    .eq("client_id", clientId)
    .order("due_date", { ascending: false });
  if (error) throw error;
  return data.map(toInvoiceWithBalance);
}

export async function getLatestInvoiceForClient(clientId: string): Promise<InvoiceWithBalance | null> {
  const supabase = await createSupabaseClient();
  const { data, error } = await supabase
    .from("invoice_balances")
    .select("*")
    .eq("client_id", clientId)
    .order("due_date", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return toInvoiceWithBalance(data);
}

/** Bills every active client without an invoice for (year, month) — idempotent. Returns the count created. */
export async function generateMonthlyInvoices(orgId: string, year: number, month: number): Promise<number> {
  const supabase = await createSupabaseClient();
  const { data, error } = await supabase.rpc("generate_monthly_invoices", {
    p_org_id: orgId,
    p_year: year,
    p_month: month,
  });
  if (error) throw error;
  return data;
}

/**
 * amount_paisa, paid_paisa (sum of payments), balance_paisa, and derived
 * status, from the invoice_balances view (see migration
 * 20260704044823_core_tenant_tables.sql).
 */
export async function getInvoiceWithBalance(invoiceId: string): Promise<InvoiceWithBalance | null> {
  const supabase = await createSupabaseClient();
  const { data, error } = await supabase
    .from("invoice_balances")
    .select("*")
    .eq("invoice_id", invoiceId)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return toInvoiceWithBalance(data);
}
