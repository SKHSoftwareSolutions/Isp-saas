"use client";

import { useState } from "react";
import { Field } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { inputClass } from "@/components/ui/input-styles";
import { formatCnicDisplay } from "@/lib/pppoe";
import { completeOnboardingAction } from "./actions";

export function OnboardingForm() {
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [phone, setPhone] = useState("");
  const [cnicDigits, setCnicDigits] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setPending(true);
    const result = await completeOnboardingAction({ name, city, phone, ownerCnic: cnicDigits });
    setPending(false);
    if (result?.error) setError(result.error);
  };

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <Field label="ISP name">
        <input
          className={inputClass}
          placeholder="e.g. Lahore Fiber Link"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoFocus
        />
      </Field>
      <Field label="City">
        <input className={inputClass} placeholder="e.g. Lahore" value={city} onChange={(e) => setCity(e.target.value)} />
      </Field>
      <Field label="Phone">
        <input className={inputClass} placeholder="03XX-XXXXXXX" value={phone} onChange={(e) => setPhone(e.target.value)} />
      </Field>
      <Field label="Your CNIC">
        <input
          className={`${inputClass} tabular-nums`}
          placeholder="42101-1234567-1"
          value={formatCnicDisplay(cnicDigits)}
          onChange={(e) => setCnicDigits(e.target.value.replace(/\D/g, "").slice(0, 13))}
          maxLength={15}
        />
      </Field>
      {error && <p className="text-xs text-red">{error}</p>}
      <Button type="submit" disabled={pending}>
        {pending ? "Setting up…" : "Finish setting up my ISP"}
      </Button>
    </form>
  );
}
