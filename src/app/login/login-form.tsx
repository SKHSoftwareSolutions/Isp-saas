"use client";

import { useState } from "react";
import Link from "next/link";
import { loginAction } from "./actions";
import { loginSchema } from "@/lib/validators/auth";
import { Field } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { inputClass } from "@/components/ui/input-styles";
import { GoogleButton } from "@/components/auth/GoogleButton";

export function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Enter a valid email and password.");
      return;
    }
    setError(null);
    setPending(true);
    const result = await loginAction(parsed.data);
    setPending(false);
    if (result?.error) setError(result.error);
  };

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
      <Field label="Password">
        <input
          type="password"
          className={inputClass}
          placeholder="••••••••"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </Field>
      {error && <p className="text-xs text-red">{error}</p>}
      <div className="flex justify-end -mt-1">
        <Link href="/forgot-password" className="text-xs font-semibold text-teal">
          Forgot password?
        </Link>
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </Button>

      <div className="flex items-center gap-3 -my-1">
        <span className="h-px flex-1 bg-line" />
        <span className="text-[11px] text-sub">or</span>
        <span className="h-px flex-1 bg-line" />
      </div>

      <GoogleButton redirectTo="/app" />

      <p className="text-xs text-center text-sub">
        New to Rabta?{" "}
        <Link href="/signup" className="font-semibold text-teal">
          Create an account
        </Link>
      </p>
    </form>
  );
}
