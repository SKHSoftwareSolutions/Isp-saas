"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { signupAction, verifySignupOtpAction, resendSignupOtpAction } from "./actions";
import { orgDetailsSchema, ownerAccountSchema, verifySignupSchema } from "@/lib/validators/auth";
import { Field } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { inputClass } from "@/components/ui/input-styles";
import { PasswordStrengthMeter } from "@/components/ui/PasswordStrengthMeter";
import { GoogleButton } from "@/components/auth/GoogleButton";
import { formatCnicDisplay } from "@/lib/pppoe";

type FormState = {
  name: string;
  city: string;
  phone: string;
  fullName: string;
  cnicDigits: string;
  email: string;
  password: string;
};

const initialState: FormState = {
  name: "",
  city: "",
  phone: "",
  fullName: "",
  cnicDigits: "",
  email: "",
  password: "",
};

const RESEND_COOLDOWN_SECONDS = 30;

export function SignupWizard() {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [f, setF] = useState<FormState>(initialState);
  const [otp, setOtp] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const set = (key: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setF((cur) => ({ ...cur, [key]: e.target.value }));

  const goNext = () => {
    const parsed = orgDetailsSchema.safeParse(f);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please fill in your ISP details.");
      return;
    }
    setError(null);
    setStep(2);
  };

  const onSubmitAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = ownerAccountSchema.safeParse({ ...f, cnic: f.cnicDigits });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please check your account details.");
      return;
    }
    setError(null);
    setPending(true);
    const result = await signupAction({ ...f, cnic: f.cnicDigits });
    setPending(false);
    if (result?.error) {
      setError(result.error);
      return;
    }
    setCooldown(RESEND_COOLDOWN_SECONDS);
    setStep(3);
  };

  const onSubmitOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: f.name,
      city: f.city,
      phone: f.phone,
      email: f.email,
      token: otp,
      ownerCnic: f.cnicDigits,
    };
    const parsed = verifySignupSchema.safeParse(payload);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Enter the 6-digit code.");
      return;
    }
    setError(null);
    setPending(true);
    const result = await verifySignupOtpAction(payload);
    setPending(false);
    if (result?.error) setError(result.error);
  };

  const onResend = async () => {
    if (cooldown > 0) return;
    setError(null);
    const result = await resendSignupOtpAction(f.email);
    if (result.error) setError(result.error);
    else setCooldown(RESEND_COOLDOWN_SECONDS);
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center gap-1.5 text-xs font-semibold">
        {(["1. ISP details", "2. Your account", "3. Verify email"] as const).map((label, i) => (
          <span
            key={label}
            className={`px-2.5 py-1 rounded-full whitespace-nowrap ${
              step === i + 1 ? "bg-teal text-white" : "bg-teal-tint text-teal-dark"
            }`}
          >
            {label}
          </span>
        ))}
      </div>

      {step === 1 && (
        <div className="flex flex-col gap-4">
          <Field label="ISP name">
            <input
              className={inputClass}
              placeholder="e.g. Lahore Fiber Link"
              value={f.name}
              onChange={set("name")}
              autoFocus
            />
          </Field>
          <Field label="City">
            <input className={inputClass} placeholder="e.g. Lahore" value={f.city} onChange={set("city")} />
          </Field>
          <Field label="Phone">
            <input
              className={inputClass}
              placeholder="03XX-XXXXXXX"
              value={f.phone}
              onChange={set("phone")}
            />
          </Field>
          {error && <p className="text-xs text-red">{error}</p>}
          <Button type="button" onClick={goNext}>
            Continue
          </Button>

          <div className="flex items-center gap-3 -my-1">
            <span className="h-px flex-1 bg-line" />
            <span className="text-[11px] text-sub">or</span>
            <span className="h-px flex-1 bg-line" />
          </div>

          <GoogleButton redirectTo="/app" />
        </div>
      )}

      {step === 2 && (
        <form onSubmit={onSubmitAccount} className="flex flex-col gap-4">
          <Field label="Your full name">
            <input
              className={inputClass}
              placeholder="e.g. Imran Aslam"
              value={f.fullName}
              onChange={set("fullName")}
              autoFocus
            />
          </Field>
          <Field label="CNIC">
            <input
              className={`${inputClass} tabular-nums`}
              placeholder="42101-1234567-1"
              value={formatCnicDisplay(f.cnicDigits)}
              onChange={(e) => setF((cur) => ({ ...cur, cnicDigits: e.target.value.replace(/\D/g, "").slice(0, 13) }))}
              maxLength={15}
            />
          </Field>
          <Field label="Email">
            <input
              type="email"
              className={inputClass}
              placeholder="you@yourisp.pk"
              value={f.email}
              onChange={set("email")}
            />
          </Field>
          <Field label="Password">
            <input
              type="password"
              className={inputClass}
              placeholder="At least 8 characters"
              value={f.password}
              onChange={set("password")}
            />
          </Field>
          <PasswordStrengthMeter password={f.password} />
          {error && <p className="text-xs text-red">{error}</p>}
          <div className="flex gap-3">
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setError(null);
                setStep(1);
              }}
            >
              Back
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Sending code…" : "Create account"}
            </Button>
          </div>
        </form>
      )}

      {step === 3 && (
        <form onSubmit={onSubmitOtp} className="flex flex-col gap-4">
          <p className="text-sm text-sub -mt-1">
            We sent a 6-digit code to <span className="font-semibold text-ink">{f.email}</span>. Enter it
            below to confirm your account.
          </p>
          <Field label="Verification code">
            <input
              className={`${inputClass} tabular-nums text-center text-lg tracking-[0.5em]`}
              placeholder="000000"
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
              maxLength={6}
              autoFocus
            />
          </Field>
          {error && <p className="text-xs text-red">{error}</p>}
          <Button type="submit" disabled={pending || otp.length !== 6}>
            {pending ? "Verifying…" : "Verify & create account"}
          </Button>
          <button
            type="button"
            onClick={onResend}
            disabled={cooldown > 0}
            className="text-xs font-semibold text-teal disabled:text-sub disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 outline-teal"
          >
            {cooldown > 0 ? `Resend code in ${cooldown}s` : "Resend code"}
          </button>
        </form>
      )}

      <p className="text-xs text-center text-sub">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-teal">
          Sign in
        </Link>
      </p>
    </div>
  );
}
