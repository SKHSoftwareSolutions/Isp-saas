import { Socket } from "net";
import https from "https";
import { decrypt } from "@/lib/crypto";

// RouterOS v7 REST API client. Each router exposes /rest/... over its
// www-ssl service (HTTPS + HTTP Basic Auth) — see docs/connect-mikrotik.md
// for how an ISP owner sets this up. Uses Node's https module directly
// (rather than fetch) so we can toggle certificate verification per router,
// since MikroTik ships a self-signed cert by default.

export type RouterConnection = {
  host: string | null;
  apiPort: number | null;
  apiUsername: string | null;
  apiPasswordEncrypted: string | null;
  allowSelfSignedCert: boolean;
};

export type PPPoEActiveSession = { username: string; active: boolean };

export interface MikrotikClient {
  getPPPoEActive(router: RouterConnection): Promise<PPPoEActiveSession[]>;
  disableUser(router: RouterConnection, username: string): Promise<void>;
  enableUser(router: RouterConnection, username: string): Promise<void>;
}

/** Thrown for any router-side failure (unreachable, auth, timeout) — callers queue a pending_router_actions row instead of failing the whole request. */
export class RouterUnreachableError extends Error {}

function isConfigured(router: RouterConnection): router is RouterConnection & {
  host: string;
  apiPort: number;
  apiUsername: string;
  apiPasswordEncrypted: string;
} {
  return !!(router.host && router.apiPort && router.apiUsername && router.apiPasswordEncrypted);
}

function restRequest(
  router: RouterConnection & { host: string; apiPort: number; apiUsername: string; apiPasswordEncrypted: string },
  method: string,
  path: string,
  body?: unknown,
  timeoutMs = 5000,
): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const password = decrypt(router.apiPasswordEncrypted);
    const auth = Buffer.from(`${router.apiUsername}:${password}`).toString("base64");
    const payload = body ? JSON.stringify(body) : undefined;

    const req = https.request(
      {
        host: router.host,
        port: router.apiPort,
        path: `/rest${path}`,
        method,
        headers: {
          Authorization: `Basic ${auth}`,
          "Content-Type": "application/json",
          ...(payload ? { "Content-Length": Buffer.byteLength(payload) } : {}),
        },
        rejectUnauthorized: !router.allowSelfSignedCert,
        timeout: timeoutMs,
      },
      (res) => {
        let data = "";
        res.on("data", (chunk) => (data += chunk));
        res.on("end", () => {
          if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) {
            try {
              resolve(data ? JSON.parse(data) : null);
            } catch {
              resolve(null);
            }
          } else {
            reject(new RouterUnreachableError(`RouterOS API returned ${res.statusCode}: ${data.slice(0, 200)}`));
          }
        });
      },
    );

    req.on("timeout", () => {
      req.destroy();
      reject(new RouterUnreachableError(`Router did not respond within ${timeoutMs}ms`));
    });
    req.on("error", (err) => reject(new RouterUnreachableError(err.message)));

    if (payload) req.write(payload);
    req.end();
  });
}

class RouterOsClient implements MikrotikClient {
  async getPPPoEActive(router: RouterConnection): Promise<PPPoEActiveSession[]> {
    if (!isConfigured(router)) return [];
    const data = (await restRequest(router, "GET", "/ppp/active")) as { name: string }[] | null;
    return (data ?? []).map((session) => ({ username: session.name, active: true }));
  }

  private async findSecretId(
    router: RouterConnection & { host: string; apiPort: number; apiUsername: string; apiPasswordEncrypted: string },
    username: string,
  ): Promise<string> {
    const data = (await restRequest(
      router,
      "GET",
      `/ppp/secret?name=${encodeURIComponent(username)}`,
    )) as { ".id": string }[] | null;
    const id = data?.[0]?.[".id"];
    if (!id) throw new RouterUnreachableError(`No PPPoE secret named "${username}" found on this router`);
    return id;
  }

  async disableUser(router: RouterConnection, username: string): Promise<void> {
    if (!isConfigured(router)) {
      throw new RouterUnreachableError("This router has no API credentials configured");
    }
    const id = await this.findSecretId(router, username);
    await restRequest(router, "PATCH", `/ppp/secret/${id}`, { disabled: "true" });
    // Also drop any currently-active session so the change takes effect immediately.
    const active = (await restRequest(router, "GET", `/ppp/active?name=${encodeURIComponent(username)}`)) as
      | { ".id": string }[]
      | null;
    if (active?.[0]?.[".id"]) {
      await restRequest(router, "DELETE", `/ppp/active/${active[0][".id"]}`).catch(() => {
        // Best-effort — the secret is already disabled, so the session will drop on its own soon regardless.
      });
    }
  }

  async enableUser(router: RouterConnection, username: string): Promise<void> {
    if (!isConfigured(router)) {
      throw new RouterUnreachableError("This router has no API credentials configured");
    }
    const id = await this.findSecretId(router, username);
    await restRequest(router, "PATCH", `/ppp/secret/${id}`, { disabled: "false" });
  }
}

export const mikrotik: MikrotikClient = new RouterOsClient();

/** Plain TCP reachability check used by the "Sync now" router action and router-health's online/offline dot. */
export function checkRouterReachable(host: string, port: number, timeoutMs = 3000): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = new Socket();
    let settled = false;

    const finish = (result: boolean) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      resolve(result);
    };

    socket.setTimeout(timeoutMs);
    socket.once("connect", () => finish(true));
    socket.once("timeout", () => finish(false));
    socket.once("error", () => finish(false));
    socket.connect(port, host);
  });
}
