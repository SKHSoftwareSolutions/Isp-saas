"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Ban, RotateCcw, Send, Eye, MapPin, UserPlus, Banknote } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Toast } from "@/components/ui/Toast";
import { useToast } from "@/components/ui/useToast";
import { PaymentModal } from "@/components/billing/PaymentModal";
import { AddClientModal } from "./AddClientModal";
import { toggleSuspendAction, sendReminderAction } from "./actions";
import { formatPKR } from "@/lib/format";
import type { Client } from "@/data/clients";
import type { InvoiceWithBalance } from "@/data/invoices";
import type { Package } from "@/data/packages";
import type { Router } from "@/data/routers";

function clientDisplayStatus(client: Client, billing: InvoiceWithBalance | undefined): string {
  if (client.status === "suspended") return "Suspended";
  if (billing?.status === "overdue") return "Overdue";
  if (billing?.status === "partial") return "Partial";
  return "Active";
}

function effectivePlan(client: Client, packages: Package[]): { label: string; feePaisa: number | null } {
  if (client.package_id) {
    const pkg = packages.find((p) => p.id === client.package_id);
    return { label: pkg ? pkg.name : "Package", feePaisa: pkg?.price_paisa ?? null };
  }
  return {
    label: client.speed_mbps ? `${client.speed_mbps} Mbps` : "Custom plan",
    feePaisa: client.price_paisa,
  };
}

export function ClientsTable({
  clients,
  billingByClient,
  packages,
  routers,
  searchTerm,
}: {
  clients: Client[];
  billingByClient: Record<string, InvoiceWithBalance>;
  packages: Package[];
  routers: Router[];
  searchTerm: string;
}) {
  const router = useRouter();
  const { message, showToast } = useToast();
  const [addOpen, setAddOpen] = useState(false);
  const [payFor, setPayFor] = useState<{
    invoice: InvoiceWithBalance;
    clientName: string;
    planLabel: string;
  } | null>(null);
  const [pendingAction, setPendingAction] = useState<string | null>(null);

  const onSuspend = async (clientId: string) => {
    setPendingAction(clientId);
    const result = await toggleSuspendAction(clientId);
    setPendingAction(null);
    if (result.error) showToast(result.error);
    else if (result.message) showToast(result.message);
    router.refresh();
  };

  const onRemind = async (clientId: string) => {
    setPendingAction(clientId);
    const result = await sendReminderAction(clientId);
    setPendingAction(null);
    if (result.error) showToast(result.error);
    else if (result.message) showToast(result.message);
  };

  return (
    <>
      <div className="flex justify-end -mt-2">
        <button
          onClick={() => setAddOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold text-white transition-transform hover:-translate-y-0.5 bg-teal focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 outline-teal"
        >
          <UserPlus size={15} /> Add client
        </button>
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm" style={{ minWidth: 900 }}>
            <thead>
              <tr className="bg-[#FAFCFB] border-b border-line">
                {["Client", "Package", "Monthly fee", "Balance", "Status", "Due date", "Actions"].map((h) => (
                  <th key={h} className="text-left px-5 py-3.5 text-xs font-semibold uppercase text-sub tracking-wide">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {clients.map((c) => {
                const billing = billingByClient[c.id];
                const status = clientDisplayStatus(c, billing);
                const partial = billing?.status === "partial";
                const plan = effectivePlan(c, packages);
                return (
                  <tr key={c.id} className="hover:bg-[#FAFCFB] transition-colors border-b border-line">
                    <td className="px-5 py-4">
                      <Link href={`/app/clients/${c.id}`} className="text-left block">
                        <div className="font-semibold text-ink">{c.name}</div>
                        <div className="text-xs mt-0.5 flex items-center gap-1 text-sub">
                          <MapPin size={11} /> <span className="truncate max-w-[220px]">{c.address}</span>
                        </div>
                      </Link>
                    </td>
                    <td className="px-5 py-4 text-ink">{plan.label}</td>
                    <td className="px-5 py-4 font-semibold tabular-nums text-ink">
                      {plan.feePaisa ? formatPKR(plan.feePaisa) : "—"}
                    </td>
                    <td className="px-5 py-4 tabular-nums">
                      {!billing || billing.balancePaisa === 0 ? (
                        <span className="text-xs font-semibold text-green">Cleared</span>
                      ) : (
                        <div>
                          <span className={`font-semibold ${partial ? "text-blue" : "text-amber"}`}>
                            {formatPKR(billing.balancePaisa)}
                          </span>
                          {partial && <div className="text-[11px] text-sub">of {formatPKR(billing.amountPaisa)}</div>}
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <Badge status={status} />
                    </td>
                    <td className={`px-5 py-4 tabular-nums ${status === "Overdue" ? "text-amber" : "text-sub"}`}>
                      {billing ? new Date(billing.dueDate).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—"}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-1.5">
                        {billing && billing.balancePaisa > 0 && (
                          <button
                            title="Record payment"
                            onClick={() => setPayFor({ invoice: billing, clientName: c.name, planLabel: plan.label })}
                            className="p-2 rounded-lg transition-colors hover:bg-green-50 text-green focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 outline-teal"
                          >
                            <Banknote size={16} />
                          </button>
                        )}
                        <button
                          title={c.status === "suspended" ? "Reconnect" : "Suspend"}
                          disabled={pendingAction === c.id}
                          onClick={() => onSuspend(c.id)}
                          className="p-2 rounded-lg transition-colors hover:bg-red-50 disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 outline-teal"
                        >
                          {c.status === "suspended" ? (
                            <RotateCcw size={16} className="text-green" />
                          ) : (
                            <Ban size={16} className="text-red" />
                          )}
                        </button>
                        <button
                          title="Send reminder"
                          disabled={pendingAction === c.id}
                          onClick={() => onRemind(c.id)}
                          className="p-2 rounded-lg transition-colors hover:bg-teal-tint text-teal disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 outline-teal"
                        >
                          <Send size={16} />
                        </button>
                        <Link
                          href={`/app/clients/${c.id}`}
                          title="View details"
                          className="p-2 rounded-lg transition-colors hover:bg-teal-tint text-sub"
                        >
                          <Eye size={16} />
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {clients.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-sm text-sub">
                    {searchTerm ? `No clients match "${searchTerm}".` : "No clients yet — add your first one above."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {addOpen && (
        <AddClientModal
          packages={packages}
          routers={routers}
          onClose={() => setAddOpen(false)}
          onSuccess={({ username }) => {
            setAddOpen(false);
            showToast(`Client added — PPPoE login "${username}" ready to share`);
            router.refresh();
          }}
        />
      )}

      {payFor && (
        <PaymentModal
          invoiceId={payFor.invoice.invoiceId}
          clientName={payFor.clientName}
          packageLabel={payFor.planLabel}
          amountPaisa={payFor.invoice.amountPaisa}
          paidPaisa={payFor.invoice.paidPaisa}
          balancePaisa={payFor.invoice.balancePaisa}
          onClose={() => setPayFor(null)}
          onSuccess={(msg) => {
            setPayFor(null);
            showToast(msg);
            router.refresh();
          }}
        />
      )}

      <Toast message={message} />
    </>
  );
}
