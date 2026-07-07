import fs from "node:fs";
import path from "node:path";

// Integration tests (e.g. src/data/__tests__/tenant-isolation.test.ts) run as
// plain Node processes, not inside Next.js — so .env.local isn't loaded
// automatically the way `next dev`/`next build` load it.
const envPath = path.resolve(__dirname, ".env.local");
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const value = trimmed.slice(eq + 1).trim();
    if (key && !(key in process.env)) {
      process.env[key] = value;
    }
  }
}
