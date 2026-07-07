import { createClient as createSupabaseClient } from "@/lib/supabase/server";
import { decrypt, encrypt } from "@/lib/crypto";
import type { Tables, TablesUpdate } from "@/lib/database.types";

export type Client = Tables<"clients">;
export type ClientStatus = Client["status"];

export type ClientListFilter = "all" | "active" | "suspended" | "overdue";

export type ClientListParams = {
  search?: string;
  filter?: ClientListFilter;
  page?: number;
  pageSize?: number;
};

export type ClientListResult = {
  clients: Client[];
  total: number;
};

/** Search over name/address/plan, status filter chips, and range-based pagination (25/page). */
export async function listClientsPaginated(params: ClientListParams = {}): Promise<ClientListResult> {
  const { search, filter = "all", page = 1, pageSize = 25 } = params;
  const supabase = await createSupabaseClient();

  let overdueClientIds: string[] | null = null;
  if (filter === "overdue") {
    const { data, error } = await supabase.from("invoice_balances").select("client_id").eq("status", "overdue");
    if (error) throw error;
    overdueClientIds = Array.from(new Set((data ?? []).map((r) => r.client_id).filter((id): id is string => !!id)));
    if (overdueClientIds.length === 0) {
      return { clients: [], total: 0 };
    }
  }

  let query = supabase.from("clients").select("*", { count: "exact" }).is("archived_at", null);

  if (filter === "active") query = query.eq("status", "active");
  if (filter === "suspended") query = query.eq("status", "suspended");
  if (overdueClientIds) query = query.in("id", overdueClientIds);

  const term = search?.trim();
  if (term) {
    const orParts = [`name.ilike.%${term}%`, `address.ilike.%${term}%`];
    const { data: matchingPackages } = await supabase.from("packages").select("id").ilike("name", `%${term}%`);
    const packageIds = (matchingPackages ?? []).map((p) => p.id);
    if (packageIds.length > 0) {
      orParts.push(`package_id.in.(${packageIds.join(",")})`);
    }
    query = query.or(orParts.join(","));
  }

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  const { data, error, count } = await query.order("created_at", { ascending: false }).range(from, to);
  if (error) throw error;

  return { clients: data, total: count ?? 0 };
}

export async function listClients(): Promise<Client[]> {
  const supabase = await createSupabaseClient();
  const { data, error } = await supabase
    .from("clients")
    .select("*")
    .is("archived_at", null)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data;
}

export async function getClient(clientId: string): Promise<Client | null> {
  const supabase = await createSupabaseClient();
  const { data, error } = await supabase.from("clients").select("*").eq("id", clientId).maybeSingle();
  if (error) throw error;
  return data;
}

export type NewClientInput = {
  name: string;
  phone: string;
  cnic: string;
  address: string;
  city: string | null;
  packageId: string | null;
  speedMbps: number | null;
  pricePaisa: number | null;
  routerId: string | null;
  onu: string | null;
  username: string;
  passwordPlaintext: string;
  billingDay: number;
};

/** Inserts the client and its first invoice in one transaction (create_client_with_invoice). Returns the new client id. */
export async function createClientWithInvoice(orgId: string, input: NewClientInput): Promise<string> {
  const supabase = await createSupabaseClient();

  // Generated Args types don't mark these nullable even though the SQL
  // function accepts NULL for all of them (Postgres doesn't track per-param
  // nullability) — the cast below works around that codegen gap, not a real risk.
  /* eslint-disable @typescript-eslint/no-explicit-any */
  const { data, error } = await supabase.rpc("create_client_with_invoice", {
    p_org_id: orgId,
    p_name: input.name,
    p_phone: input.phone,
    p_cnic: input.cnic,
    p_address: input.address,
    p_city: input.city,
    p_package_id: input.packageId,
    p_speed_mbps: input.speedMbps,
    p_price_paisa: input.pricePaisa,
    p_router_id: input.routerId,
    p_onu: input.onu,
    p_username: input.username,
    p_password_encrypted: encrypt(input.passwordPlaintext),
    p_billing_day: input.billingDay,
  } as any);
  /* eslint-enable @typescript-eslint/no-explicit-any */
  if (error) throw error;
  return data;
}

export async function updateClient(
  clientId: string,
  input: Omit<TablesUpdate<"clients">, "org_id" | "id" | "created_at">,
): Promise<Client> {
  const supabase = await createSupabaseClient();
  const { data, error } = await supabase.from("clients").update(input).eq("id", clientId).select().single();
  if (error) throw error;
  return data;
}

export async function setClientStatus(clientId: string, status: ClientStatus): Promise<Client> {
  return updateClient(clientId, { status });
}

export async function archiveClient(clientId: string): Promise<Client> {
  return updateClient(clientId, { archived_at: new Date().toISOString() });
}

/** Decrypted PPPoE credentials for the "reveal" toggle on the client detail page. */
export async function getClientCredentials(
  clientId: string,
): Promise<{ username: string | null; password: string | null }> {
  const supabase = await createSupabaseClient();
  const { data, error } = await supabase
    .from("clients")
    .select("username, pppoe_password_encrypted")
    .eq("id", clientId)
    .maybeSingle();
  if (error) throw error;
  if (!data) return { username: null, password: null };
  return {
    username: data.username,
    password: data.pppoe_password_encrypted ? decrypt(data.pppoe_password_encrypted) : null,
  };
}

/**
 * Billing snapshot for a client's most recent invoice, shaped for list/detail
 * display exactly like the design reference (Cleared / "Rs X of Rs Y" partial
 * / Overdue / Unpaid).
 */
export type ClientBilling =
  | { kind: "none" }
  | { kind: "cleared" }
  | { kind: "partial"; amountPaisa: number; paidPaisa: number; balancePaisa: number; dueDate: string }
  | { kind: "overdue"; amountPaisa: number; balancePaisa: number; dueDate: string }
  | { kind: "unpaid"; amountPaisa: number; balancePaisa: number; dueDate: string };

export async function getClientBilling(clientId: string): Promise<ClientBilling> {
  const supabase = await createSupabaseClient();
  const { data, error } = await supabase
    .from("invoice_balances")
    .select("*")
    .eq("client_id", clientId)
    .order("due_date", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  if (!data) return { kind: "none" };

  const amountPaisa = data.amount_paisa!;
  const balancePaisa = data.balance_paisa!;
  const paidPaisa = data.paid_paisa!;
  const dueDate = data.due_date!;

  switch (data.status) {
    case "paid":
      return { kind: "cleared" };
    case "partial":
      return { kind: "partial", amountPaisa, paidPaisa, balancePaisa, dueDate };
    case "overdue":
      return { kind: "overdue", amountPaisa, balancePaisa, dueDate };
    default:
      return { kind: "unpaid", amountPaisa, balancePaisa, dueDate };
  }
}
