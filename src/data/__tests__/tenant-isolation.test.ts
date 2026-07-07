import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";

// The most important test in the repo: proves Postgres RLS actually isolates
// tenants, using two real users in two real orgs against the live database
// (not mocks — RLS bugs don't show up against a mocked client). Everything
// else in src/data leans on RLS instead of app-level org_id filtering, so if
// this test is wrong, every other tenant-scoped query is silently unsafe.

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !ANON_KEY || !SERVICE_ROLE_KEY) {
  throw new Error(
    "tenant-isolation.test.ts requires NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, and " +
      "SUPABASE_SERVICE_ROLE_KEY in .env.local — this test runs against the real linked Supabase project.",
  );
}

const admin = createClient<Database>(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const stamp = Date.now();
const PASSWORD = "Isolation-Test-Pw1!";

type Tenant = {
  userId: string;
  orgId: string;
  client: SupabaseClient<Database>;
};

function anonClient(): SupabaseClient<Database> {
  return createClient<Database>(SUPABASE_URL!, ANON_KEY!, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

async function createTenant(label: string): Promise<Tenant> {
  const email = `isolation-${label}-${stamp}@example.com`;

  const { data: created, error: createErr } = await admin.auth.admin.createUser({
    email,
    password: PASSWORD,
    email_confirm: true,
  });
  if (createErr || !created.user) {
    throw createErr ?? new Error(`createUser for ${label} returned no user`);
  }

  const client = anonClient();
  const { error: signInErr } = await client.auth.signInWithPassword({ email, password: PASSWORD });
  if (signInErr) throw signInErr;

  const { data: orgId, error: rpcErr } = await client.rpc("create_organization", {
    p_name: `Isolation Test Org ${label} ${stamp}`,
    p_city: "Lahore",
    p_phone: "0300-0000000",
  });
  if (rpcErr || !orgId) {
    throw rpcErr ?? new Error(`create_organization for ${label} returned no id`);
  }

  return { userId: created.user.id, orgId, client };
}

let orgA: Tenant;
let orgB: Tenant;
let clientAId: string;

beforeAll(async () => {
  orgA = await createTenant("a");
  orgB = await createTenant("b");

  const { data: clientRow, error } = await orgA.client
    .from("clients")
    .insert({
      org_id: orgA.orgId,
      name: "Org A Client",
      phone: "0300-1111111",
      address: "House 1, Org A Street, Lahore",
      speed_mbps: 20,
      price_paisa: 250000,
    })
    .select()
    .single();
  if (error || !clientRow) throw error ?? new Error("failed to seed org A's client");
  clientAId = clientRow.id;
});

afterAll(async () => {
  for (const org of [orgA, orgB]) {
    if (!org) continue;
    await admin.auth.admin.deleteUser(org.userId);
    await admin.from("organizations").delete().eq("id", org.orgId);
  }
});

describe("tenant isolation (RLS)", () => {
  it("user B selecting org A's clients gets zero rows", async () => {
    const { data, error } = await orgB.client.from("clients").select("*").eq("org_id", orgA.orgId);
    expect(error).toBeNull();
    expect(data).toEqual([]);
  });

  it("user B inserting a client with org A's org_id is rejected by RLS (WITH CHECK)", async () => {
    const { error } = await orgB.client.from("clients").insert({
      org_id: orgA.orgId,
      name: "Intruder Client",
      phone: "0300-2222222",
      address: "Should never be persisted",
      speed_mbps: 20,
      price_paisa: 250000,
    });

    expect(error).not.toBeNull();
    expect(error!.message).toMatch(/row-level security/i);

    const { data: leaked } = await admin
      .from("clients")
      .select("id")
      .eq("org_id", orgA.orgId)
      .eq("name", "Intruder Client");
    expect(leaked).toEqual([]);
  });

  it("user B cannot update org A's client row", async () => {
    const { data: updateResult, error } = await orgB.client
      .from("clients")
      .update({ name: "Hijacked" })
      .eq("id", clientAId)
      .select();

    // RLS's USING clause filters the row out before the update ever matches
    // it — zero rows affected, not a thrown error.
    expect(error).toBeNull();
    expect(updateResult).toEqual([]);

    const { data: unchanged } = await admin.from("clients").select("name").eq("id", clientAId).single();
    expect(unchanged?.name).toBe("Org A Client");
  });

  it("user B cannot delete org A's client row", async () => {
    const { data: deleteResult, error } = await orgB.client
      .from("clients")
      .delete()
      .eq("id", clientAId)
      .select();

    expect(error).toBeNull();
    expect(deleteResult).toEqual([]);

    const { data: stillThere } = await admin.from("clients").select("id").eq("id", clientAId).maybeSingle();
    expect(stillThere).not.toBeNull();
  });

  it("logged-out (anon) client sees zero rows on tenant tables", async () => {
    const anon = anonClient();
    const [clients, invoices, orgs] = await Promise.all([
      anon.from("clients").select("*"),
      anon.from("invoices").select("*"),
      anon.from("organizations").select("*"),
    ]);
    expect(clients.error).toBeNull();
    expect(clients.data).toEqual([]);
    expect(invoices.error).toBeNull();
    expect(invoices.data).toEqual([]);
    expect(orgs.error).toBeNull();
    expect(orgs.data).toEqual([]);
  });

  it("logged-out (anon) client can read public_isp_pages", async () => {
    const anon = anonClient();
    const { data, error } = await anon.from("public_isp_pages").select("*").eq("org_id", orgA.orgId);
    expect(error).toBeNull();
    expect(data).toHaveLength(1);
    expect(data![0].org_id).toBe(orgA.orgId);
  });
});
