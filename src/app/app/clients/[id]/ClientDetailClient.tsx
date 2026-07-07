"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Phone,
  MapPin,
  Send,
  Ban,
  RotateCcw,
  Banknote,
  MessageCircle,
  Eye,
  Download,
  Pencil,
  Archive,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Toast } from "@/components/ui/Toast";
import { useToast } from "@/components/ui/useToast";
import { PaymentModal } from "@/components/billing/PaymentModal";
import { EditClientModal } from "./EditClientModal";
import { toggleSuspendAction, sendReminderAction, archiveClientAction } from "../actions";
import { formatPKR, getInitials, timeAgo } from "@/lib/format";
import { formatCnicDisplay } from "@/lib/pppoe";
import type { Client } from "@/data/clients";
import type { InvoiceWithBalance } from "@/data/invoices";
import type { Payment } from "@/data/payments";
import type { Message } from "@/data/messages";
import type { Package } from "@/data/packages";
import type { Router } from "@/data/routers";
import type { PendingRouterAction } from "@/data/pendingRouterActions";

function clientDisplayStatus(client: Client, invoice: InvoiceWithBalance | null): string {
  if (client.status === "suspended") return "Suspended";
  if (invoice?.status === "overdue") return "Overdue";
  if (invoice?.status === "partial") return "Partial";
  return "Active";
}

function effectivePlanLabel(client: Client, packages: Package[]): string {
  if (client.package_id) {
    const pkg = packages.find((p) => p.id === client.package_id);
    return pkg ? pkg.name : "Package";
  }
  return client.speed_mbps ? `${client.speed_mbps} Mbps` : "Custom plan";
}

export function ClientDetailClient({
  client,
  latestInvoice,
  invoices,
  payments,
  messages,
  credentials,
  packages,
  routers,
  pendingRouterActions,
}: {
  client: Client;
  latestInvoice: InvoiceWithBalance | null;
  invoices: InvoiceWithBalance[];
  payments: Payment[];
  messages: Message[];
  credentials: { username: string | null; password: string | null };
  packages: Package[];
  routers: Router[];
  pendingRouterActions: PendingRouterAction[];
}) {
  const router = useRouter();
  const { message, showToast } = useToast();
  const [payOpen, setPayOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [pending, setPending] = useState(false);

  const status = clientDisplayStatus(client, latestInvoice);
  const planLabel = effectivePlanLabel(client, packages);
  const routerName = routers.find((r) => r.id === client.router_id)?.name ?? "Unassigned";
  const suspended = client.status === "suspended";
  const bal = latestInvoice?.balancePaisa ?? 0;

  const onSuspend = async () => {
    setPending(true);
    const result = await toggleSuspendAction(client.id);
    setPending(false);
    if (result.error) showToast(result.error);
    else if (result.message) showToast(result.message);
    router.refresh();
  };

  const onRemind = async () => {
    setPending(true);
    const result = await sendReminderAction(client.id);
    setPending(false);
    if (result.error) showToast(result.error);
    else if (result.message) showToast(result.message);
    router.refresh();
  };

  const onArchive = async () => {
    if (!confirm(`Archive ${client.name}? They'll be hidden from the client list.`)) return;
    await archiveClientAction(client.id);
  };

  return (
    <div className="flex flex-col gap-5">
      <Card className="p-6 flex flex-col md:flex-row md:items-center gap-5 justify-between">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-lg font-bold text-white shrink-0 bg-teal font-display">
            {getInitials(client.name)}
          </div>
          <div>
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-xl font-bold font-display text-ink">{client.name}</h1>
              <Badge status={status} />
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1.5 text-sm text-sub">
              <span className="inline-flex items-center gap-1">
                <Phone size={13} /> {client.phone}
              </span>
              <span className="inline-flex items-center gap-1">
                <MapPin size={13} /> {client.address}
              </span>
              {client.cnic && <span>CNIC {formatCnicDisplay(client.cnic)}</span>}
              <span>Client since {new Date(client.joined_at).toLocaleDateString("en-GB", { month: "short", year: "numeric" })}</span>
            </div>
          </div>
        </div>
        <div className="flex gap-2.5 flex-wrap">
          {bal > 0 && (
            <button
              onClick={() => setPayOpen(true)}
              className="px-4 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center gap-2 text-white transition-transform hover:-translate-y-0.5 bg-green focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 outline-teal"
            >
              <Banknote size={15} /> Record payment
            </button>
          )}
          <button
            onClick={onRemind}
            disabled={pending}
            className="px-4 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center gap-2 bg-white transition-colors hover:bg-teal-tint border border-line text-teal disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 outline-teal"
          >
            <Send size={15} /> Send reminder
          </button>
          <button
            onClick={onSuspend}
            disabled={pending}
            className={`px-4 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center gap-2 text-white transition-transform hover:-translate-y-0.5 disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 outline-teal ${
              suspended ? "bg-green" : "bg-red"
            }`}
          >
            {suspended ? (
              <>
                <RotateCcw size={15} /> Reconnect client
              </>
            ) : (
              <>
                <Ban size={15} /> Suspend client
              </>
            )}
          </button>
          <button
            onClick={() => setEditOpen(true)}
            className="p-2.5 rounded-xl bg-white border border-line text-sub hover:bg-teal-tint focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 outline-teal"
            title="Edit client"
          >
            <Pencil size={15} />
          </button>
          <button
            onClick={onArchive}
            className="p-2.5 rounded-xl bg-white border border-line text-sub hover:bg-red-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 outline-teal"
            title="Archive client"
          >
            <Archive size={15} />
          </button>
        </div>
      </Card>

      {pendingRouterActions.length > 0 && (
        <div className="rounded-xl px-4 py-3 flex items-center gap-3 bg-amber-bg text-amber">
          <RotateCcw size={15} className="shrink-0" />
          <p className="text-sm font-medium">
            The router couldn&apos;t be reached to {pendingRouterActions[0].action === "disable" ? "suspend" : "reconnect"}{" "}
            this connection — it&apos;s queued and will retry automatically once the router is back online.
          </p>
        </div>
      )}

      {latestInvoice && bal > 0 && (
        <div
          className={`rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center gap-3 justify-between ${
            latestInvoice.status === "partial" ? "bg-blue-bg" : "bg-amber-bg"
          }`}
        >
          <p className={`text-sm font-medium ${latestInvoice.status === "partial" ? "text-blue" : "text-amber"}`}>
            {latestInvoice.status === "partial" ? (
              <>
                Partial payment received — <b className="tabular-nums">{formatPKR(latestInvoice.paidPaisa)}</b> paid,{" "}
                <b className="tabular-nums">{formatPKR(bal)}</b> still pending.
              </>
            ) : (
              <>
                <b className="tabular-nums">{formatPKR(bal)}</b> pending, due{" "}
                {new Date(latestInvoice.dueDate).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}.
              </>
            )}
          </p>
          <button
            onClick={() => setPayOpen(true)}
            className={`self-start sm:self-auto px-4 py-2 rounded-lg text-sm font-semibold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 outline-teal ${
              latestInvoice.status === "partial" ? "bg-blue" : "bg-amber"
            }`}
          >
            Record payment
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="p-6">
          <h2 className="font-semibold mb-4 font-display text-ink">Connection details</h2>
          {[
            ["Package", planLabel],
            ["Monthly fee", client.price_paisa ? formatPKR(client.price_paisa) : packages.find((p) => p.id === client.package_id)?.price_paisa ? formatPKR(packages.find((p) => p.id === client.package_id)!.price_paisa) : "—"],
            ["Router", routerName],
            ["ONU / device ID", client.onu ?? "—"],
          ].map(([k, v], i) => (
            <div key={k} className={`flex justify-between py-2.5 text-sm ${i ? "border-t border-line" : ""}`}>
              <span className="text-sub">{k}</span>
              <span className="font-semibold text-right tabular-nums text-ink">{v}</span>
            </div>
          ))}

          {(credentials.username || credentials.password) && (
            <div className="mt-4 rounded-xl p-4 bg-teal-tint">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-semibold text-teal-dark">PPPoE login given to client</p>
                <button
                  onClick={() => setShowPass((s) => !s)}
                  className="text-xs font-semibold text-teal-dark inline-flex items-center gap-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 outline-teal"
                >
                  <Eye size={12} /> {showPass ? "Hide" : "Reveal"}
                </button>
              </div>
              <div className="flex justify-between text-sm py-1">
                <span className="text-teal-dark">Username</span>
                <span className="font-mono font-semibold text-ink">{credentials.username ?? "—"}</span>
              </div>
              <div className="flex justify-between text-sm py-1">
                <span className="text-teal-dark">Password</span>
                <span className="font-mono font-semibold text-ink">
                  {showPass ? (credentials.password ?? "—") : "••••••••••"}
                </span>
              </div>
            </div>
          )}
        </Card>

        <Card className="p-6 lg:col-span-2">
          <h2 className="font-semibold mb-4 font-display text-ink">Invoices &amp; payments</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm" style={{ minWidth: 480 }}>
              <thead>
                <tr className="border-b border-line">
                  {["Period", "Amount", "Status", "Due", "PDF"].map((h) => (
                    <th key={h} className="text-left pb-2.5 text-xs font-semibold uppercase text-sub tracking-wide">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {invoices.map((inv) => (
                  <tr key={inv.invoiceId} className="border-b border-line">
                    <td className="py-3 font-medium text-ink">
                      {new Date(inv.dueDate).toLocaleDateString("en-US", { month: "short", year: "numeric" })}
                    </td>
                    <td className="py-3 tabular-nums text-ink">
                      {inv.status === "partial" ? `${formatPKR(inv.paidPaisa)} / ${formatPKR(inv.amountPaisa)}` : formatPKR(inv.amountPaisa)}
                    </td>
                    <td className="py-3">
                      <Badge status={inv.status === "paid" ? "Paid" : inv.status === "partial" ? "Partial" : inv.status === "overdue" ? "Overdue" : "Unpaid"} />
                    </td>
                    <td className="py-3 tabular-nums text-sub">
                      {new Date(inv.dueDate).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                    </td>
                    <td className="py-3">
                      <a href={`/api/invoices/${inv.invoiceId}/pdf`} className="text-teal inline-flex items-center gap-1 text-xs font-semibold">
                        <Download size={13} /> PDF
                      </a>
                    </td>
                  </tr>
                ))}
                {invoices.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-sub">
                      No invoices yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {payments.length > 0 && (
            <>
              <h3 className="font-semibold mt-6 mb-3 text-sm text-ink">Payment receipts</h3>
              <div className="flex flex-col divide-y divide-line">
                {payments.map((p) => (
                  <div key={p.id} className="flex items-center justify-between py-2 text-sm">
                    <span className="text-sub">
                      {new Date(p.paid_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })} ·{" "}
                      {p.method.replace("_", " ")}
                    </span>
                    <div className="flex items-center gap-3">
                      <span className="font-semibold tabular-nums text-ink">{formatPKR(p.amount_paisa)}</span>
                      <a href={`/api/payments/${p.id}/receipt`} className="text-teal inline-flex items-center gap-1 text-xs font-semibold">
                        <Download size={13} /> Receipt
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </Card>
      </div>

      <Card className="p-6">
        <div className="flex items-center gap-2 mb-4">
          <span className="w-8 h-8 rounded-full flex items-center justify-center bg-[#DCF8C6]">
            <MessageCircle size={16} className="text-[#128C7E]" />
          </span>
          <div>
            <h2 className="font-semibold font-display text-ink">WhatsApp log</h2>
            <p className="text-xs text-sub">Reminders sent from Rabta and replies from {client.name.split(" ")[0]}</p>
          </div>
        </div>
        <div className="rounded-xl p-4 md:p-6 flex flex-col gap-3 bg-[#EFEAE2]">
          {messages.length === 0 && <p className="text-sm text-sub">No messages yet.</p>}
          {messages.map((m) => (
            <div
              key={m.id}
              className={`max-w-[85%] md:max-w-[65%] rounded-xl px-3.5 py-2.5 text-sm shadow-sm ${
                m.direction === "outbound" ? "self-end bg-[#D9FDD3]" : "self-start bg-white"
              }`}
              style={{
                color: "#111B21",
                borderTopRightRadius: m.direction === "outbound" ? 4 : 12,
                borderTopLeftRadius: m.direction === "inbound" ? 4 : 12,
              }}
            >
              <p className="leading-snug">{m.body}</p>
              <p className="text-[10px] mt-1 text-right tabular-nums" style={{ color: "#667781" }}>
                {timeAgo(m.sent_at)}
                {m.direction === "outbound" ? (m.status === "read" ? " ✓✓" : m.status === "delivered" ? " ✓✓" : m.status === "sent" ? " ✓" : " ⏳") : ""}
              </p>
            </div>
          ))}
        </div>
      </Card>

      {payOpen && latestInvoice && bal > 0 && (
        <PaymentModal
          invoiceId={latestInvoice.invoiceId}
          clientName={client.name}
          packageLabel={planLabel}
          amountPaisa={latestInvoice.amountPaisa}
          paidPaisa={latestInvoice.paidPaisa}
          balancePaisa={latestInvoice.balancePaisa}
          onClose={() => setPayOpen(false)}
          onSuccess={(msg) => {
            setPayOpen(false);
            showToast(msg);
            router.refresh();
          }}
        />
      )}

      {editOpen && (
        <EditClientModal
          client={client}
          routers={routers}
          onClose={() => setEditOpen(false)}
          onSuccess={(msg) => {
            setEditOpen(false);
            showToast(msg);
            router.refresh();
          }}
        />
      )}

      <Toast message={message} />
    </div>
  );
}
