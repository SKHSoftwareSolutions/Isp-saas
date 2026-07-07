"use client";

import { useState } from "react";
import { CheckCircle2, Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Toast } from "@/components/ui/Toast";
import { useToast } from "@/components/ui/useToast";
import { PaymentModal } from "@/components/billing/PaymentModal";
import { sendReminderAction } from "@/app/app/clients/actions";
import { formatPKR } from "@/lib/format";
import type { InvoiceWithBalance } from "@/data/invoices";

type Row = InvoiceWithBalance & { clientName: string; packageLabel: string };

const STATUS_LABEL: Record<string, string> = { paid: "Paid", partial: "Partial", overdue: "Overdue", unpaid: "Unpaid" };

export function BillingTable({ rows }: { rows: Row[] }) {
  const router = useRouter();
  const { message, showToast } = useToast();
  const [payFor, setPayFor] = useState<Row | null>(null);

  const onRemind = async (clientId: string, clientName: string) => {
    const result = await sendReminderAction(clientId);
    if (result.error) showToast(result.error);
    else showToast(result.message ?? `Reminder sent to ${clientName}`);
  };

  return (
    <>
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm" style={{ minWidth: 920 }}>
            <thead>
              <tr className="bg-[#FAFCFB] border-b border-line">
                {["Client", "Package", "Amount", "Due date", "Status", "Actions"].map((h) => (
                  <th key={h} className="text-left px-5 py-3.5 text-xs font-semibold uppercase text-sub tracking-wide">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((inv) => {
                const st = STATUS_LABEL[inv.status] ?? "Unpaid";
                return (
                  <tr key={inv.invoiceId} className="hover:bg-[#FAFCFB] transition-colors border-b border-line">
                    <td className="px-5 py-4 font-semibold text-ink">{inv.clientName}</td>
                    <td className="px-5 py-4 text-sub">{inv.packageLabel}</td>
                    <td className="px-5 py-4 font-semibold tabular-nums text-ink">
                      {st === "Partial" ? (
                        <div>
                          <span className="text-blue">{formatPKR(inv.paidPaisa)}</span>
                          <span className="text-xs font-normal text-sub"> of {formatPKR(inv.amountPaisa)}</span>
                          <div className="mt-1.5 h-1.5 rounded-full w-24 overflow-hidden bg-line">
                            <div
                              className="h-full rounded-full bg-blue"
                              style={{ width: `${Math.min(100, (inv.paidPaisa / inv.amountPaisa) * 100)}%` }}
                            />
                          </div>
                        </div>
                      ) : (
                        formatPKR(inv.amountPaisa)
                      )}
                    </td>
                    <td className="px-5 py-4 tabular-nums text-sub">
                      {new Date(inv.dueDate).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                    </td>
                    <td className="px-5 py-4">
                      <Badge status={st} />
                    </td>
                    <td className="px-5 py-4">
                      {st !== "Paid" ? (
                        <div className="flex gap-2">
                          <button
                            onClick={() => setPayFor(inv)}
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors hover:bg-green-100 bg-green-bg text-green whitespace-nowrap focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 outline-teal"
                          >
                            Record payment
                          </button>
                          <button
                            onClick={() => onRemind(inv.clientId, inv.clientName)}
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors hover:bg-teal-tint bg-teal-tint text-teal whitespace-nowrap inline-flex items-center gap-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 outline-teal"
                          >
                            <Send size={12} /> Remind
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs inline-flex items-center gap-1 text-sub">
                          <CheckCircle2 size={13} className="text-green" /> Cleared
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-sm text-sub">
                    No invoices in this filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {payFor && (
        <PaymentModal
          invoiceId={payFor.invoiceId}
          clientName={payFor.clientName}
          packageLabel={payFor.packageLabel}
          amountPaisa={payFor.amountPaisa}
          paidPaisa={payFor.paidPaisa}
          balancePaisa={payFor.balancePaisa}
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
