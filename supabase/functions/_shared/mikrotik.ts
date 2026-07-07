// RouterOS v7 REST API client (Deno side — see src/lib/mikrotik.ts for the
// full Node.js version used by suspend/reconnect actions, which is the
// primary path since it can tolerate self-signed certs).
//
// Known platform limitation: Deno's fetch() has no per-request way to
// disable TLS certificate verification (only a process-launch CLI flag,
// which Supabase Edge Functions don't expose per function). Since MikroTik
// ships a self-signed cert by default, this Deno client will fail with a
// TLS error against most routers unless the ISP has installed a real
// certificate — router-health's retry loop below only resolves
// pending_router_actions for routers where that call actually succeeds; if
// it doesn't, the row stays queued and resolves next time the owner clicks
// "Sync now" in the app (Node.js, which does support self-signed certs).

import { decrypt } from "./crypto.ts";

export type RouterConnection = {
  host: string | null;
  apiPort: number | null;
  apiUsername: string | null;
  apiPasswordEncrypted: string | null;
};

function isConfigured(router: RouterConnection): router is RouterConnection & {
  host: string;
  apiPort: number;
  apiUsername: string;
  apiPasswordEncrypted: string;
} {
  return !!(router.host && router.apiPort && router.apiUsername && router.apiPasswordEncrypted);
}

async function restRequest(
  router: RouterConnection & { host: string; apiPort: number; apiUsername: string; apiPasswordEncrypted: string },
  encryptionKey: string,
  method: string,
  path: string,
  body?: unknown,
): Promise<unknown> {
  const password = decrypt(router.apiPasswordEncrypted, encryptionKey);
  const auth = btoa(`${router.apiUsername}:${password}`);
  const res = await fetch(`https://${router.host}:${router.apiPort}/rest${path}`, {
    method,
    headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(`RouterOS API returned ${res.status}`);
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

export async function enableUser(router: RouterConnection, encryptionKey: string, username: string): Promise<void> {
  if (!isConfigured(router)) throw new Error("Router has no API credentials configured");
  const secrets = (await restRequest(router, encryptionKey, "GET", `/ppp/secret?name=${encodeURIComponent(username)}`)) as
    | { ".id": string }[]
    | null;
  const id = secrets?.[0]?.[".id"];
  if (!id) throw new Error(`No PPPoE secret named "${username}" found`);
  await restRequest(router, encryptionKey, "PATCH", `/ppp/secret/${id}`, { disabled: "false" });
}

export async function disableUser(router: RouterConnection, encryptionKey: string, username: string): Promise<void> {
  if (!isConfigured(router)) throw new Error("Router has no API credentials configured");
  const secrets = (await restRequest(router, encryptionKey, "GET", `/ppp/secret?name=${encodeURIComponent(username)}`)) as
    | { ".id": string }[]
    | null;
  const id = secrets?.[0]?.[".id"];
  if (!id) throw new Error(`No PPPoE secret named "${username}" found`);
  await restRequest(router, encryptionKey, "PATCH", `/ppp/secret/${id}`, { disabled: "true" });
}

export function checkRouterReachable(host: string, port: number, timeoutMs = 3000): Promise<boolean> {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (result: boolean) => {
      if (settled) return;
      settled = true;
      resolve(result);
    };

    const timer = setTimeout(() => finish(false), timeoutMs);

    Deno.connect({ hostname: host, port })
      .then((conn) => {
        clearTimeout(timer);
        conn.close();
        finish(true);
      })
      .catch(() => {
        clearTimeout(timer);
        finish(false);
      });
  });
}
