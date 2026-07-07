import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";

// Runs against the real linked Supabase project (not mocks) — the same
// reasoning as tenant-isolation.test.ts: invoice math lives in Postgres
// functions (generate_monthly_invoices, record_payment) and the
// invoice_balances view, so a mocked client can't catch a real regression
// in that SQL.

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !ANON_KEY || !SERVICE_ROLE_KEY) {
  throw new Error(
    "invoice-math.test.ts requires NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, and " +
      "SUPABASE_SERVICE_ROLE_KEY in .env.local — this test runs against the real linked Supabase project.",
  );
}

const admin = createClient<Database>(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const stamp = Date.now();
const PASSWORD = "Invoice-Math-Test-Pw1!";
const PRICE_PAISA = 250_000; // Rs 2,500

// A period safely in the future relative to whenever this test actually
// runs, so the invoice's due_date is never in the past — otherwise
// invoice_balances would correctly (and confusingly, for this test) report
// "overdue" instead of "unpaid" before any payment is recorded.
const future = new Date();
future.setMonth(future.getMonth() + 6);
const TEST_YEAR = future.getFullYear();
const TEST_MONTH = future.getMonth() + 1;

let userId: string;
let orgId: string;
let client: SupabaseClient<Database>;
let clientId: string;

beforeAll(async () => {
  const email = `invoice-math-${stamp}@example.com`;
  const { data: created, error: createErr } = await admin.auth.admin.createUser({
    email,
    password: PASSWORD,
    email_confirm: true,
  });
  if (createErr || !created.user) throw createErr ?? new Error("createUser returned no user");
  userId = created.user.id;

  client = createClient<Database>(SUPABASE_URL!, ANON_KEY!, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { error: signInErr } = await client.auth.signInWithPassword({ email, password: PASSWORD });
  if (signInErr) throw signInErr;

  const { data: newOrgId, error: rpcErr } = await client.rpc("create_organization", {
    p_name: `Invoice Math Test Org ${stamp}`,
    p_city: "Lahore",
    p_phone: "0300-0000000",
  });
  if (rpcErr || !newOrgId) throw rpcErr ?? new Error("create_organization returned no id");
  orgId = newOrgId;

  const { data: clientRow, error: clientErr } = await client
    .from("clients")
    .insert({
      org_id: orgId,
      name: "Invoice Math Test Client",
      phone: "0300-9999999",
      address: "House 1, Test Street, Lahore",
      speed_mbps: 20,
      price_paisa: PRICE_PAISA,
      billing_day: 1,
    })
    .select()
    .single();
  if (clientErr || !clientRow) throw clientErr ?? new Error("failed to seed client");
  clientId = clientRow.id;
});

afterAll(async () => {
  if (orgId) await admin.from("organizations").delete().eq("id", orgId);
  if (userId) await admin.auth.admin.deleteUser(userId);
});

describe("invoice generation is idempotent", () => {
  it("generates exactly one invoice per client per period", async () => {
    const { data: count, error } = await client.rpc("generate_monthly_invoices", {
      p_org_id: orgId,
      p_year: TEST_YEAR,
      p_month: TEST_MONTH,
    });
    expect(error).toBeNull();
    expect(count).toBe(1);
  });

  it("re-running the same period generates zero additional invoices", async () => {
    const { data: count, error } = await client.rpc("generate_monthly_invoices", {
      p_org_id: orgId,
      p_year: TEST_YEAR,
      p_month: TEST_MONTH,
    });
    expect(error).toBeNull();
    expect(count).toBe(0);

    const { data: invoices } = await client
      .from("invoices")
      .select("id")
      .eq("client_id", clientId)
      .eq("period_year", TEST_YEAR)
      .eq("period_month", TEST_MONTH);
    expect(invoices).toHaveLength(1);
  });
});

describe("invoice_balances reflects partial and full payments correctly", () => {
  let invoiceId: string;

  beforeAll(async () => {
    const { data } = await client
      .from("invoices")
      .select("id")
      .eq("client_id", clientId)
      .eq("period_year", TEST_YEAR)
      .eq("period_month", TEST_MONTH)
      .single();
    invoiceId = data!.id;
  });

  it("starts unpaid with the full balance outstanding", async () => {
    const { data, error } = await client.from("invoice_balances").select("*").eq("invoice_id", invoiceId).single();
    expect(error).toBeNull();
    expect(data!.paid_paisa).toBe(0);
    expect(data!.balance_paisa).toBe(PRICE_PAISA);
    expect(data!.status).toBe("unpaid");
  });

  it("a partial payment leaves the correct remaining balance and status", async () => {
    const partial = 100_000; // Rs 1,000 of Rs 2,500
    const { error: payErr } = await client.rpc("record_payment", {
      p_org_id: orgId,
      p_invoice_id: invoiceId,
      p_amount_paisa: partial,
      p_method: "cash",
    });
    expect(payErr).toBeNull();

    const { data } = await client.from("invoice_balances").select("*").eq("invoice_id", invoiceId).single();
    expect(data!.paid_paisa).toBe(partial);
    expect(data!.balance_paisa).toBe(PRICE_PAISA - partial);
    expect(data!.status).toBe("partial");
  });

  it("paying the remaining balance marks the invoice paid with zero balance", async () => {
    const remaining = PRICE_PAISA - 100_000;
    const { error: payErr } = await client.rpc("record_payment", {
      p_org_id: orgId,
      p_invoice_id: invoiceId,
      p_amount_paisa: remaining,
      p_method: "jazzcash",
    });
    expect(payErr).toBeNull();

    const { data } = await client.from("invoice_balances").select("*").eq("invoice_id", invoiceId).single();
    expect(data!.paid_paisa).toBe(PRICE_PAISA);
    expect(data!.balance_paisa).toBe(0);
    expect(data!.status).toBe("paid");
  });

  it("rejects a payment that would exceed the remaining balance", async () => {
    const { error } = await client.rpc("record_payment", {
      p_org_id: orgId,
      p_invoice_id: invoiceId,
      p_amount_paisa: 1,
      p_method: "cash",
    });
    expect(error).not.toBeNull();
    expect(error!.message).toMatch(/exceed/i);

    // Balance must be unaffected by the rejected attempt.
    const { data } = await client.from("invoice_balances").select("*").eq("invoice_id", invoiceId).single();
    expect(data!.balance_paisa).toBe(0);
    expect(data!.status).toBe("paid");
  });

  it("rejects a zero or negative payment amount", async () => {
    const { error: zeroErr } = await client.rpc("record_payment", {
      p_org_id: orgId,
      p_invoice_id: invoiceId,
      p_amount_paisa: 0,
      p_method: "cash",
    });
    expect(zeroErr).not.toBeNull();

    const { error: negErr } = await client.rpc("record_payment", {
      p_org_id: orgId,
      p_invoice_id: invoiceId,
      p_amount_paisa: -500,
      p_method: "cash",
    });
    expect(negErr).not.toBeNull();
  });
});
