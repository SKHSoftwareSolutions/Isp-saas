"use client";

import { useState } from "react";
import { resetPasswordAction } from "./actions";
import { resetPasswordSchema } from "@/lib/validators/auth";
import { Field } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { inputClass } from "@/components/ui/input-styles";

export function ResetPasswordForm() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirm) {
      setError("Passwords don't match.");
      return;
    }
    const parsed = resetPasswordSchema.safeParse({ password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Enter a password with at least 8 characters.");
      return;
    }
    setError(null);
    setPending(true);
    const result = await resetPasswordAction(parsed.data);
    setPending(false);
    if (result?.error) setError(result.error);
  };

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <Field label="New password">
        <input
          type="password"
          className={inputClass}
          placeholder="At least 8 characters"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoFocus
        />
      </Field>
      <Field label="Confirm new password">
        <input
          type="password"
          className={inputClass}
          placeholder="Re-enter your new password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
        />
      </Field>
      {error && <p className="text-xs text-red">{error}</p>}
      <Button type="submit" disabled={pending}>
        {pending ? "Saving…" : "Save new password"}
      </Button>
    </form>
  );
}
