"use client";

import { useState } from "react";
import { Banknote } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Field } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { inputClass } from "@/components/ui/input-styles";
import { formatPKR } from "@/lib/format";
import { recordPaymentAction } from "@/app/app/billing/actions";
import type { PaymentMethod } from "@/data/payments";

const METHODS: { value: PaymentMethod; label: string }[] = [
  { value: "cash", label: "Cash" },
  { value: "jazzcash", label: "JazzCash" },
  { value: "easypaisa", label: "EasyPaisa" },
  { value: "bank_transfer", label: "Bank transfer" },
];

export function PaymentModal({
  invoiceId,
  clientName,
  packageLabel,
  amountPaisa,
  paidPaisa,
  balancePaisa,
  onClose,
  onSuccess,
}: {
  invoiceId: string;
  clientName: string;
  packageLabel: string;
  amountPaisa: number;
  paidPaisa: number;
  balancePaisa: number;
  onClose: () => void;
  onSuccess: (message: string) => void;
}) {
  const [amount, setAmount] = useState(balancePaisa / 100);
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const num = Math.round(Number(amount) * 100) || 0;
  const valid = num > 0 && num <= balancePaisa;
  const willBePartial = valid && num < balancePaisa;

  const quick = [
    { label: `Full — ${formatPKR(balancePaisa)}`, val: balancePaisa },
    { label: `Half — ${formatPKR(Math.round(balancePaisa / 2))}`, val: Math.round(balancePaisa / 2) },
  ];

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) {
      setError(`Amount can't be more than the remaining ${formatPKR(balancePaisa)}.`);
      return;
    }
    setError(null);
    setPending(true);
    const result = await recordPaymentAction({ invoiceId, amountPaisa: num, method });
    setPending(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    onSuccess(result.message ?? "Payment recorded");
  };

  return (
    <Modal title="Record payment" subtitle={`${clientName} · ${packageLabel}`} onClose={onClose}>
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <div className="rounded-xl p-4 flex items-center justify-between bg-[#FAFCFB] border border-line">
          <div>
            <p className="text-xs text-sub">Remaining on this invoice</p>
            <p className="text-xl font-bold font-display tabular-nums text-ink">{formatPKR(balancePaisa)}</p>
          </div>
          {paidPaisa > 0 && (
            <div className="text-right">
              <p className="text-xs text-sub">Already paid</p>
              <p className="text-sm font-semibold tabular-nums text-blue">
                {formatPKR(paidPaisa)} of {formatPKR(amountPaisa)}
              </p>
            </div>
          )}
        </div>

        <Field label="Amount received">
          <div className="flex gap-2 mb-2">
            {quick.map((q) => (
              <button
                key={q.label}
                type="button"
                onClick={() => setAmount(q.val / 100)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors tabular-nums focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 outline-teal ${
                  num === q.val ? "bg-teal text-white" : "bg-teal-tint text-teal-dark"
                }`}
              >
                {q.label}
              </button>
            ))}
          </div>
          <div className="relative">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-sub">Rs</span>
            <input
              type="number"
              min="1"
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value))}
              className={`${inputClass} pl-10 tabular-nums`}
            />
          </div>
        </Field>

        <Field label="Payment method">
          <div className="grid grid-cols-2 gap-2">
            {METHODS.map((m) => (
              <button
                key={m.value}
                type="button"
                onClick={() => setMethod(m.value)}
                className={`py-2.5 rounded-xl text-sm font-medium transition-colors border focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 outline-teal ${
                  method === m.value ? "bg-teal-tint border-teal text-teal-dark" : "bg-white border-line text-sub"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </Field>

        {willBePartial && (
          <div className="rounded-xl px-4 py-3 text-xs flex items-center gap-2 bg-blue-bg text-blue">
            <Banknote size={14} className="shrink-0" />
            Partial payment — <b className="tabular-nums">{formatPKR(balancePaisa - num)}</b> will stay pending on
            this invoice.
          </div>
        )}
        {num > balancePaisa && (
          <p className="text-xs text-red">Amount can&apos;t be more than the remaining {formatPKR(balancePaisa)}.</p>
        )}
        {error && <p className="text-xs text-red">{error}</p>}

        <div className="flex gap-3 pt-1">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={pending || !valid}>
            {pending ? "Recording…" : `Record ${valid ? formatPKR(num) : "payment"}`}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
