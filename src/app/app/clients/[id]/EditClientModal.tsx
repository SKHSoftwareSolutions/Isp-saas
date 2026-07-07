"use client";

import { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Field } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { inputClass } from "@/components/ui/input-styles";
import { formatCnicDisplay } from "@/lib/pppoe";
import { updateClientSchema } from "@/lib/validators/clients";
import { updateClientAction } from "../actions";
import type { Client } from "@/data/clients";
import type { Router } from "@/data/routers";

export function EditClientModal({
  client,
  routers,
  onClose,
  onSuccess,
}: {
  client: Client;
  routers: Router[];
  onClose: () => void;
  onSuccess: (message: string) => void;
}) {
  const [name, setName] = useState(client.name);
  const [phone, setPhone] = useState(client.phone);
  const [cnicDigits, setCnicDigits] = useState(client.cnic ?? "");
  const [address, setAddress] = useState(client.address);
  const [city, setCity] = useState(client.city ?? "");
  const [routerId, setRouterId] = useState(client.router_id ?? "");
  const [onu, setOnu] = useState(client.onu ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name,
      phone,
      cnic: cnicDigits,
      address,
      city: city || null,
      routerId: routerId || null,
      onu: onu || null,
    };
    const parsed = updateClientSchema.safeParse(payload);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please check the form.");
      return;
    }
    setError(null);
    setPending(true);
    const result = await updateClientAction(client.id, payload);
    setPending(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    onSuccess(result.message ?? "Client updated");
  };

  return (
    <Modal title="Edit client" onClose={onClose}>
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <Field label="Full name">
          <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} autoFocus />
        </Field>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Phone">
            <input className={inputClass} value={phone} onChange={(e) => setPhone(e.target.value)} />
          </Field>
          <Field label="CNIC">
            <input
              className={`${inputClass} tabular-nums`}
              value={formatCnicDisplay(cnicDigits)}
              onChange={(e) => setCnicDigits(e.target.value.replace(/\D/g, "").slice(0, 13))}
              maxLength={15}
            />
          </Field>
        </div>
        <Field label="Installation address">
          <textarea
            rows={2}
            className={`${inputClass} resize-none`}
            value={address}
            onChange={(e) => setAddress(e.target.value)}
          />
        </Field>
        <Field label="City">
          <input className={inputClass} value={city} onChange={(e) => setCity(e.target.value)} />
        </Field>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Router">
            <select className={inputClass} value={routerId} onChange={(e) => setRouterId(e.target.value)}>
              <option value="">Unassigned</option>
              {routers.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} — {r.area}
                </option>
              ))}
            </select>
          </Field>
          <Field label="ONU / device ID">
            <input className={inputClass} value={onu} onChange={(e) => setOnu(e.target.value)} />
          </Field>
        </div>

        {error && <p className="text-xs text-red">{error}</p>}

        <div className="flex gap-3 pt-1">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={pending}>
            {pending ? "Saving…" : "Save changes"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
