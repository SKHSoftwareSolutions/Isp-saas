import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";

// The payment-reminders Edge Function (supabase/functions/payment-reminders)
// can't run under vitest (it's a Deno script), but its idempotency guarantee
// is entirely a Postgres constraint: reminder_log's unique
// (invoice_id, template, sent_on_date). This test exercises that constraint
// directly against the real database — if it ever gets dropped or loosened
// in a future migration, this fails, which is exactly the regression that
// matters (a client getting the same WhatsApp reminder twice in one day).

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !ANON_KEY || !SERVICE_ROLE_KEY) {
  throw new Error(
    "reminder-idempotency.test.ts requires NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, and " +
      "SUPABASE_SERVICE_ROLE_KEY in .env.local — this test runs against the real linked Supabase project.",
  );
}

const admin = createClient<Database>(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const stamp = Date.now();
const PASSWORD = "Reminder-Idempotency-Test-Pw1!";

let userId: string;
let orgId: string;
let invoiceId: string;

beforeAll(async () => {
  const email = `reminder-idempotency-${stamp}@example.com`;
  const { data: created, error: createErr } = await admin.auth.admin.createUser({
    email,
    password: PASSWORD,
    email_confirm: true,
  });
  if (createErr || !created.user) throw createErr ?? new Error("createUser returned no user");
  userId = created.user.id;

  const anon: SupabaseClient<Database> = createClient<Database>(SUPABASE_URL!, ANON_KEY!, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { error: signInErr } = await anon.auth.signInWithPassword({ email, password: PASSWORD });
  if (signInErr) throw signInErr;

  const { data: newOrgId, error: rpcErr } = await anon.rpc("create_organization", {
    p_name: `Reminder Idempotency Test Org ${stamp}`,
    p_city: "Lahore",
    p_phone: "0300-0000000",
  });
  if (rpcErr || !newOrgId) throw rpcErr ?? new Error("create_organization returned no id");
  orgId = newOrgId;

  const { data: clientRow, error: clientErr } = await anon
    .from("clients")
    .insert({
      org_id: orgId,
      name: "Reminder Idempotency Test Client",
      phone: "0300-8888888",
      address: "House 1, Test Street, Lahore",
      speed_mbps: 20,
      price_paisa: 250_000,
      billing_day: 1,
    })
    .select()
    .single();
  if (clientErr || !clientRow) throw clientErr ?? new Error("failed to seed client");

  const { data: count, error: genErr } = await anon.rpc("generate_monthly_invoices", {
    p_org_id: orgId,
    p_year: 2026,
    p_month: 4,
  });
  if (genErr || !count) throw genErr ?? new Error("failed to generate test invoice");

  const { data: invoiceRow } = await anon
    .from("invoices")
    .select("id")
    .eq("client_id", clientRow.id)
    .eq("period_year", 2026)
    .eq("period_month", 4)
    .single();
  invoiceId = invoiceRow!.id;
});

afterAll(async () => {
  if (orgId) await admin.from("organizations").delete().eq("id", orgId);
  if (userId) await admin.auth.admin.deleteUser(userId);
});

describe("reminder_log enforces one send per (invoice, template, day)", () => {
  it("logs the first send for a template on a given day", async () => {
    const { error } = await admin
      .from("reminder_log")
      .insert({ org_id: orgId, invoice_id: invoiceId, template: "due_soon", sent_on_date: "2026-03-15" });
    expect(error).toBeNull();
  });

  it("rejects a duplicate send for the same invoice/template/day", async () => {
    const { error } = await admin
      .from("reminder_log")
      .insert({ org_id: orgId, invoice_id: invoiceId, template: "due_soon", sent_on_date: "2026-03-15" });
    expect(error).not.toBeNull();
    expect(error!.code).toBe("23505");
  });

  it("allows the same template again on a different day", async () => {
    const { error } = await admin
      .from("reminder_log")
      .insert({ org_id: orgId, invoice_id: invoiceId, template: "due_soon", sent_on_date: "2026-03-16" });
    expect(error).toBeNull();
  });

  it("allows a different template on the same day", async () => {
    const { error } = await admin
      .from("reminder_log")
      .insert({ org_id: orgId, invoice_id: invoiceId, template: "overdue_gentle", sent_on_date: "2026-03-15" });
    expect(error).toBeNull();
  });
});
