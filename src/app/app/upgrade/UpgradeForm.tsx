"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { submitUpgradeRequestAction } from "./actions";
import { submitUpgradeRequestSchema } from "@/lib/validators/upgrade";
import { Field } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { inputClass } from "@/components/ui/input-styles";
import { PLANS } from "@/lib/plans";

export function UpgradeForm({ orgId }: { orgId: string }) {
  const router = useRouter();
  const [plan, setPlan] = useState<"basic" | "pro">("basic");
  const [amount, setAmount] = useState(String(PLANS.basic.pricePaisa / 100));
  const [reference, setReference] = useState("");
  const [screenshotPath, setScreenshotPath] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const onPlanChange = (next: "basic" | "pro") => {
    setPlan(next);
    setAmount(String(PLANS[next].pricePaisa / 100));
  };

  const onFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    const supabase = createClient();
    const ext = file.name.split(".").pop() ?? "png";
    const path = `${orgId}/${Date.now()}.${ext}`;
    const { error: uploadError } = await supabase.storage.from("payment-proofs").upload(path, file);
    setUploading(false);
    if (uploadError) {
      setError(uploadError.message);
      return;
    }
    setScreenshotPath(path);
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      requestedPlan: plan,
      amountPaisa: Math.round(Number(amount) * 100),
      paymentReference: reference,
      screenshotPath,
    };
    const parsed = submitUpgradeRequestSchema.safeParse(payload);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please check the form and try again.");
      return;
    }
    setError(null);
    setMessage(null);
    setPending(true);
    const result = await submitUpgradeRequestAction(payload);
    setPending(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    setMessage(result.message ?? "Submitted");
    setReference("");
    setScreenshotPath(null);
    router.refresh();
  };

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <Field label="Plan">
        <div className="flex gap-2">
          {(["basic", "pro"] as const).map((tier) => (
            <button
              key={tier}
              type="button"
              onClick={() => onPlanChange(tier)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 outline-teal ${
                plan === tier ? "bg-teal text-white" : "bg-teal-tint text-teal-dark"
              }`}
            >
              {PLANS[tier].label}
            </button>
          ))}
        </div>
      </Field>

      <Field label="Amount sent (Rs)">
        <input
          type="number"
          min="1"
          className={`${inputClass} tabular-nums`}
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
      </Field>

      <Field label="Transaction / reference ID">
        <input
          className={inputClass}
          placeholder="e.g. bank transfer ref or JazzCash TID"
          value={reference}
          onChange={(e) => setReference(e.target.value)}
        />
      </Field>

      <Field label="Payment screenshot (optional)">
        <input type="file" accept="image/*" onChange={onFileChange} disabled={uploading} className="text-sm" />
        {uploading && <p className="text-xs mt-1 text-sub">Uploading…</p>}
        {screenshotPath && !uploading && <p className="text-xs mt-1 text-green">Screenshot attached</p>}
      </Field>

      {error && <p className="text-xs text-red">{error}</p>}
      {message && <p className="text-xs text-green">{message}</p>}

      <Button type="submit" disabled={pending || uploading} className="w-fit px-6">
        {pending ? "Submitting…" : "Submit for review"}
      </Button>
    </form>
  );
}
