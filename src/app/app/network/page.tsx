import { listRouters } from "@/data/routers";
import { listClients } from "@/data/clients";
import { NetworkClient } from "./NetworkClient";

export default async function NetworkPage() {
  const [routers, clients] = await Promise.all([listRouters(), listClients()]);

  const clientCounts: Record<string, number> = {};
  for (const c of clients) {
    if (c.router_id) clientCounts[c.router_id] = (clientCounts[c.router_id] ?? 0) + 1;
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="font-display text-2xl md:text-3xl font-bold text-ink">Network status</h1>
        <p className="text-sm mt-1 text-sub">Your MikroTik routers and connected clients</p>
      </div>
      <NetworkClient routers={routers} clientCounts={clientCounts} />
    </div>
  );
}
