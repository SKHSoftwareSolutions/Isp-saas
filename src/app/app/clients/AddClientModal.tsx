"use client";

import { useState } from "react";
import { Eye, RotateCcw, Router as RouterIcon } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { ErrorOrUpgrade } from "@/components/ui/ErrorOrUpgrade";
import { Field } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { inputClass } from "@/components/ui/input-styles";
import { newClientSchema } from "@/lib/validators/clients";
import { formatCnicDisplay, generateUsername, generatePassword } from "@/lib/pppoe";
import { createClientAction } from "./actions";
import type { Package } from "@/data/packages";
import type { Router } from "@/data/routers";

const DUE_DAYS = [1, 5, 10, 15, 20, 25];

type FormState = {
  name: string;
  phone: string;
  cnicDigits: string;
  address: string;
  city: string;
  planMode: "package" | "custom";
  packageId: string;
  speed: string;
  price: string;
  routerId: string;
  onu: string;
  billingDay: string;
  username: string;
  password: string;
};

const initial: FormState = {
  name: "",
  phone: "",
  cnicDigits: "",
  address: "",
  city: "",
  planMode: "package",
  packageId: "",
  speed: "",
  price: "",
  routerId: "",
  onu: "",
  billingDay: "5",
  username: "",
  password: "",
};

export function AddClientModal({
  packages,
  routers,
  onClose,
  onSuccess,
}: {
  packages: Package[];
  routers: Router[];
  onClose: () => void;
  onSuccess: (result: { clientId: string; username: string }) => void;
}) {
  const [f, setF] = useState<FormState>(initial);
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const set = <K extends keyof FormState>(key: K) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setF((cur) => ({ ...cur, [key]: e.target.value }));

  const generateCredentials = () => {
    if (!f.name.trim()) {
      setError("Enter the client's name first.");
      return;
    }
    setF((cur) => ({ ...cur, username: generateUsername(cur.name), password: generatePassword(10) }));
    setShowPass(true);
    setError(null);
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const payload = {
      name: f.name,
      phone: f.phone,
      cnic: f.cnicDigits,
      address: f.address,
      city: f.city || null,
      packageId: f.planMode === "package" ? f.packageId || null : null,
      speedMbps: f.planMode === "custom" ? Number(f.speed) || null : null,
      pricePaisa: f.planMode === "custom" ? Math.round(Number(f.price) * 100) || null : null,
      routerId: f.routerId || null,
      onu: f.onu || null,
      username: f.username,
      password: f.password,
      billingDay: Number(f.billingDay),
    };

    const parsed = newClientSchema.safeParse(payload);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please check the form and try again.");
      return;
    }

    setError(null);
    setPending(true);
    const result = await createClientAction(payload);
    setPending(false);

    if (result.error) {
      setError(result.error);
      return;
    }
    if (result.clientId && result.username) {
      onSuccess({ clientId: result.clientId, username: result.username });
    }
  };

  return (
    <Modal title="Add new client" subtitle="Creates the client and their first invoice" onClose={onClose}>
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <Field label="Full name">
          <input className={inputClass} placeholder="e.g. Waqas Ahmed" value={f.name} onChange={set("name")} autoFocus />
        </Field>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Phone (WhatsApp)">
            <input className={inputClass} placeholder="03XX-XXXXXXX" value={f.phone} onChange={set("phone")} />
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
        </div>

        <Field label="Installation address">
          <textarea
            rows={2}
            className={`${inputClass} resize-none`}
            placeholder="House / street, area, city"
            value={f.address}
            onChange={(e) => setF((cur) => ({ ...cur, address: e.target.value }))}
          />
        </Field>

        <Field label="City (optional)">
          <input className={inputClass} placeholder="e.g. Lahore" value={f.city} onChange={set("city")} />
        </Field>

        <div className="flex items-center gap-2 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setF((cur) => ({ ...cur, planMode: "package" }))}
            className={`px-2.5 py-1 rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 outline-teal ${f.planMode === "package" ? "bg-teal text-white" : "bg-teal-tint text-teal-dark"}`}
          >
            Choose a package
          </button>
          <button
            type="button"
            onClick={() => setF((cur) => ({ ...cur, planMode: "custom" }))}
            className={`px-2.5 py-1 rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 outline-teal ${f.planMode === "custom" ? "bg-teal text-white" : "bg-teal-tint text-teal-dark"}`}
          >
            Custom plan
          </button>
        </div>

        {f.planMode === "package" ? (
          <Field label="Package">
            <select className={inputClass} value={f.packageId} onChange={set("packageId")}>
              <option value="">Select a package…</option>
              {packages.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} — Rs {(p.price_paisa / 100).toLocaleString("en-PK")}
                </option>
              ))}
            </select>
          </Field>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Speed (Mbps)">
              <input type="number" min="1" className={`${inputClass} tabular-nums`} placeholder="e.g. 20" value={f.speed} onChange={set("speed")} />
            </Field>
            <Field label="Monthly price (Rs)">
              <input type="number" min="1" className={`${inputClass} tabular-nums`} placeholder="e.g. 2500" value={f.price} onChange={set("price")} />
            </Field>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Router (optional)">
            <select className={inputClass} value={f.routerId} onChange={set("routerId")}>
              <option value="">Assign later…</option>
              {routers.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} — {r.area}
                </option>
              ))}
            </select>
          </Field>
          <Field label="First due day">
            <select className={inputClass} value={f.billingDay} onChange={set("billingDay")}>
              {DUE_DAYS.map((d) => (
                <option key={d} value={d}>
                  {d}
                  {d === 1 ? "st" : d === 21 ? "st" : d === 2 ? "nd" : d === 3 ? "rd" : "th"} of every month
                </option>
              ))}
            </select>
          </Field>
        </div>

        <div className="rounded-xl p-4 flex flex-col gap-3 bg-[#FAFCFB] border border-line">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-sm text-ink">PPPoE login (given to the client)</span>
            <button
              type="button"
              onClick={generateCredentials}
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded-lg transition-colors hover:bg-teal-tint bg-teal-tint text-teal focus-visible:outline focus-visible:outline-2 outline-teal"
            >
              <RotateCcw size={13} /> Generate
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Username">
              <input className={inputClass} placeholder="e.g. waqas.ahmed201" value={f.username} onChange={set("username")} />
            </Field>
            <Field label="Password">
              <div className="relative">
                <input
                  type={showPass ? "text" : "password"}
                  className={`${inputClass} pr-10`}
                  placeholder="e.g. Xk4mQ9tPav"
                  value={f.password}
                  onChange={set("password")}
                />
                <button
                  type="button"
                  onClick={() => setShowPass((s) => !s)}
                  aria-label={showPass ? "Hide password" : "Show password"}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded text-sub focus-visible:outline focus-visible:outline-2 outline-teal"
                >
                  <Eye size={15} />
                </button>
              </div>
            </Field>
          </div>
        </div>

        <div className="rounded-xl px-4 py-3 text-xs flex items-center gap-2 bg-teal-tint text-teal-dark">
          <RouterIcon size={14} className="shrink-0" />
          Router and ONU ID can be assigned any time — pick one now if you already know it.
        </div>

        <ErrorOrUpgrade error={error} />

        <div className="flex gap-3 pt-1">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={pending}>
            {pending ? "Adding…" : "Add client"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
