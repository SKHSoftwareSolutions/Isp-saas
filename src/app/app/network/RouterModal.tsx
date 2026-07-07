"use client";

import { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Field } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { inputClass } from "@/components/ui/input-styles";
import { routerFormSchema } from "@/lib/validators/settings";
import { createRouterAction, updateRouterAction } from "./actions";
import type { Router } from "@/data/routers";

export function RouterModal({
  initial,
  onClose,
  onSuccess,
}: {
  initial: Router | null;
  onClose: () => void;
  onSuccess: (message: string) => void;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [model, setModel] = useState(initial?.model ?? "");
  const [area, setArea] = useState(initial?.area ?? "");
  const [host, setHost] = useState(initial?.host ?? "");
  const [apiPort, setApiPort] = useState(initial?.api_port ? String(initial.api_port) : "443");
  const [apiUsername, setApiUsername] = useState(initial?.api_username ?? "");
  const [apiPassword, setApiPassword] = useState("");
  const [allowSelfSignedCert, setAllowSelfSignedCert] = useState(initial?.allow_self_signed_cert ?? true);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const hasExistingPassword = !!initial?.api_password_encrypted;

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name,
      model,
      area,
      host: host || null,
      apiPort: apiPort ? Number(apiPort) : null,
      apiUsername: apiUsername || null,
      apiPassword: apiPassword || null,
      allowSelfSignedCert,
    };
    const parsed = routerFormSchema.safeParse(payload);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please check the form.");
      return;
    }
    setError(null);
    setPending(true);
    const result = initial ? await updateRouterAction(initial.id, payload) : await createRouterAction(payload);
    setPending(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    onSuccess(result.message ?? "Saved");
  };

  return (
    <Modal title={initial ? "Edit router" : "Add router"} onClose={onClose}>
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <Field label="Router name">
          <input className={inputClass} placeholder="e.g. RTR-JT-01" value={name} onChange={(e) => setName(e.target.value)} autoFocus />
        </Field>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Model">
            <input className={inputClass} placeholder="e.g. MikroTik hEX S" value={model} onChange={(e) => setModel(e.target.value)} />
          </Field>
          <Field label="Area">
            <input className={inputClass} placeholder="e.g. Johar Town" value={area} onChange={(e) => setArea(e.target.value)} />
          </Field>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Host (IP or hostname)">
            <input className={inputClass} placeholder="e.g. 192.168.88.1" value={host} onChange={(e) => setHost(e.target.value)} />
          </Field>
          <Field label="API port (RouterOS www-ssl service)">
            <input type="number" className={`${inputClass} tabular-nums`} value={apiPort} onChange={(e) => setApiPort(e.target.value)} />
          </Field>
        </div>

        <div className="rounded-xl p-4 flex flex-col gap-3 bg-teal-tint">
          <p className="text-xs font-semibold text-teal-dark">
            RouterOS API login — a dedicated, limited API user, not your admin login. See docs/connect-mikrotik.md.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="API username">
              <input
                className={inputClass}
                placeholder="e.g. rabta-api"
                value={apiUsername}
                onChange={(e) => setApiUsername(e.target.value)}
              />
            </Field>
            <Field label="API password">
              <input
                type="password"
                className={inputClass}
                placeholder={hasExistingPassword ? "•••••••••••••••• (unchanged)" : "Enter the API user's password"}
                value={apiPassword}
                onChange={(e) => setApiPassword(e.target.value)}
              />
            </Field>
          </div>
          <label className="flex items-center gap-2 text-xs text-teal-dark">
            <input
              type="checkbox"
              checked={allowSelfSignedCert}
              onChange={(e) => setAllowSelfSignedCert(e.target.checked)}
            />
            Router uses a self-signed certificate (default on MikroTik — leave checked unless you&apos;ve installed a real one)
          </label>
        </div>

        {error && <p className="text-xs text-red">{error}</p>}
        <div className="flex gap-3 pt-1">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={pending}>
            {pending ? "Saving…" : "Save"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
