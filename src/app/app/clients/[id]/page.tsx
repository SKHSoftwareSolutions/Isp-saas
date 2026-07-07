import { notFound } from "next/navigation";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { getClient, getClientCredentials } from "@/data/clients";
import { getLatestInvoiceForClient, listInvoiceBalancesForClient } from "@/data/invoices";
import { listPaymentsForClient } from "@/data/payments";
import { listMessagesForClient } from "@/data/messages";
import { listPackages } from "@/data/packages";
import { listRouters } from "@/data/routers";
import { listUnresolvedActionsForClient } from "@/data/pendingRouterActions";
import { ClientDetailClient } from "./ClientDetailClient";

export default async function ClientDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const [client, latestInvoice, invoices, payments, messages, credentials, packages, routers, pendingRouterActions] =
    await Promise.all([
      getClient(id),
      getLatestInvoiceForClient(id),
      listInvoiceBalancesForClient(id),
      listPaymentsForClient(id),
      listMessagesForClient(id),
      getClientCredentials(id),
      listPackages(),
      listRouters(),
      listUnresolvedActionsForClient(id),
    ]);
  if (!client) notFound();

  return (
    <div className="flex flex-col gap-5">
      <Link href="/app/clients" className="inline-flex items-center gap-1.5 text-sm font-medium self-start text-teal">
        <ChevronLeft size={16} /> Back to clients
      </Link>

      <ClientDetailClient
        client={client}
        latestInvoice={latestInvoice}
        invoices={invoices}
        payments={payments}
        messages={messages}
        credentials={credentials}
        packages={packages}
        routers={routers}
        pendingRouterActions={pendingRouterActions}
      />
    </div>
  );
}
