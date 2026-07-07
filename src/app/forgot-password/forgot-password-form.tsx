"use client";

import { useState } from "react";
import Link from "next/link";
import { forgotPasswordAction } from "./actions";
import { forgotPasswordSchema } from "@/lib/validators/auth";
import { Field } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { inputClass } from "@/components/ui/input-styles";

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = forgotPasswordSchema.safeParse({ email });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Enter a valid email.");
      return;
    }
    setError(null);
    setPending(true);
    const result = await forgotPasswordAction(parsed.data);
    setPending(false);
    if (result.error) setError(result.error);
    else setSent(true);
  };

  if (sent) {
    return (
      <div className="flex flex-col gap-3">
        <p className="text-sm text-ink">
          If an account exists for <span className="font-semibold">{email}</span>, a reset link is on
          its way. Check your inbox (and spam folder).
        </p>
        <Link href="/login" className="text-sm font-semibold text-teal">
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <Field label="Email">
        <input
          type="email"
          className={inputClass}
          placeholder="you@yourisp.pk"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoFocus
        />
      </Field>
      {error && <p className="text-xs text-red">{error}</p>}
      <Button type="submit" disabled={pending}>
        {pending ? "Sending…" : "Send reset link"}
      </Button>
      <p className="text-xs text-center text-sub">
        <Link href="/login" className="font-semibold text-teal">
          Back to sign in
        </Link>
      </p>
    </form>
  );
}
