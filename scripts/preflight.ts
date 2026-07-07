/**
 * Pre-deploy sanity check: required env vars are set, the database is
 * reachable, and there are no local migrations that haven't been pushed to
 * the linked remote project. Run before every deploy (see DEPLOYMENT.md and
 * the CI workflow).
 *
 * Usage: node scripts/preflight.ts
 */

import { execSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

const REQUIRED_ENV_VARS = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "NEXT_PUBLIC_APP_URL",
  "ENCRYPTION_KEY",
  "CRON_SECRET",
];

let ok = true;

function fail(message: string) {
  console.error(`FAIL: ${message}`);
  ok = false;
}

function pass(message: string) {
  console.log(`PASS: ${message}`);
}

async function checkEnvVars() {
  for (const name of REQUIRED_ENV_VARS) {
    if (!process.env[name]) {
      fail(`${name} is not set`);
    } else {
      pass(`${name} is set`);
    }
  }
}

async function checkDbReachable() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    fail("Cannot check DB reachability — Supabase URL/key missing");
    return;
  }
  try {
    const supabase = createClient(url, key);
    const { error } = await supabase.from("organizations").select("id").limit(1);
    if (error) {
      fail(`Database query failed: ${error.message}`);
    } else {
      pass("Database is reachable");
    }
  } catch (e) {
    fail(`Database connection threw: ${e instanceof Error ? e.message : e}`);
  }
}

function checkMigrationsCurrent() {
  const localFiles = readdirSync("supabase/migrations").filter((f) => f.endsWith(".sql"));
  if (localFiles.length === 0) {
    fail("No local migrations found — supabase/migrations is empty");
    return;
  }
  // Migration filenames are `<timestamp>_description.sql` — the CLI's JSON
  // output below only ever reports the bare timestamp, not the full name.
  const localTimestamps = localFiles.map((f) => f.split("_")[0]);

  // `migration list --linked` needs a prior `supabase link`, which stores its
  // state in the gitignored supabase/.temp/ — that won't exist in a fresh CI
  // checkout, so link explicitly first (derives the ref from the Supabase
  // URL; CI also needs SUPABASE_ACCESS_TOKEN for auth). Re-linking locally
  // when already linked is a harmless no-op.
  const projectRef = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!).hostname.split(".")[0];

  try {
    execSync(`npx supabase link --project-ref ${projectRef}`, { encoding: "utf8" });
    const raw = execSync("npx supabase migration list --linked", { encoding: "utf8" });
    // The CLI prints setup progress lines before the JSON payload — take the
    // last line, which is the actual JSON object.
    const jsonLine = raw.trim().split("\n").pop()!;
    const parsed = JSON.parse(jsonLine) as { migrations: { local: string; remote: string }[] };

    const notOnRemote = localTimestamps.filter(
      (ts) => !parsed.migrations.some((m) => m.local === ts && m.remote === ts),
    );
    if (notOnRemote.length > 0) {
      fail(`Local migrations not yet pushed to remote: ${notOnRemote.join(", ")}`);
    } else {
      pass(`All ${localFiles.length} local migrations are pushed to the remote project`);
    }
  } catch (e) {
    fail(`Could not check migration status: ${e instanceof Error ? e.message : e}`);
  }
}

async function main() {
  await checkEnvVars();
  await checkDbReachable();
  checkMigrationsCurrent();

  if (ok) {
    console.log("\nPreflight OK — safe to deploy.");
  } else {
    console.error("\nPreflight FAILED — fix the above before deploying.");
    process.exitCode = 1;
  }
}

main();
