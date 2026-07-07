"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Archive } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { Field } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { Toast } from "@/components/ui/Toast";
import { useToast } from "@/components/ui/useToast";
import { inputClass } from "@/components/ui/input-styles";
import { packageFormSchema } from "@/lib/validators/settings";
import { formatPKR } from "@/lib/format";
import { createPackageAction, updatePackageAction, removePackageAction } from "./actions";
import type { Package } from "@/data/packages";

function PackageFormModal({
  initial,
  onClose,
  onSuccess,
}: {
  initial: Package | null;
  onClose: () => void;
  onSuccess: (message: string) => void;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [speed, setSpeed] = useState(initial ? String(initial.speed_mbps) : "");
  const [price, setPrice] = useState(initial ? String(initial.price_paisa / 100) : "");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = { name, speedMbps: Number(speed), pricePaisa: Math.round(Number(price) * 100) };
    const parsed = packageFormSchema.safeParse(payload);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please check the form.");
      return;
    }
    setError(null);
    setPending(true);
    const result = initial ? await updatePackageAction(initial.id, payload) : await createPackageAction(payload);
    setPending(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    onSuccess(result.message ?? "Saved");
  };

  return (
    <Modal title={initial ? "Edit package" : "Add package"} onClose={onClose}>
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <Field label="Package name">
          <input className={inputClass} placeholder="e.g. 20 Mbps Home" value={name} onChange={(e) => setName(e.target.value)} autoFocus />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Speed (Mbps)">
            <input type="number" min="1" className={`${inputClass} tabular-nums`} value={speed} onChange={(e) => setSpeed(e.target.value)} />
          </Field>
          <Field label="Monthly price (Rs)">
            <input type="number" min="1" className={`${inputClass} tabular-nums`} value={price} onChange={(e) => setPrice(e.target.value)} />
          </Field>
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

export function PackagesManager({ packages }: { packages: Package[] }) {
  const router = useRouter();
  const { message, showToast } = useToast();
  const [modalFor, setModalFor] = useState<"new" | Package | null>(null);

  const onRemove = async (pkg: Package) => {
    if (!confirm(`Remove "${pkg.name}"?`)) return;
    const result = await removePackageAction(pkg.id);
    if (result.error) showToast(result.error);
    else showToast(result.message ?? "Removed");
    router.refresh();
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end">
        <button
          onClick={() => setModalFor("new")}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold text-white bg-teal hover:-translate-y-0.5 transition-transform focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 outline-teal"
        >
          <Plus size={15} /> Add package
        </button>
      </div>

      <Card className="overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-[#FAFCFB] border-b border-line">
              {["Package", "Speed", "Monthly price", "Status", "Actions"].map((h) => (
                <th key={h} className="text-left px-5 py-3.5 text-xs font-semibold uppercase text-sub tracking-wide">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {packages.map((p) => (
              <tr key={p.id} className="border-b border-line">
                <td className="px-5 py-4 font-semibold text-ink">{p.name}</td>
                <td className="px-5 py-4 tabular-nums text-ink">{p.speed_mbps} Mbps</td>
                <td className="px-5 py-4 tabular-nums font-semibold text-ink">{formatPKR(p.price_paisa)}</td>
                <td className="px-5 py-4">
                  {p.archived_at ? (
                    <span className="text-xs font-semibold text-sub">Archived</span>
                  ) : (
                    <span className="text-xs font-semibold text-green">Active</span>
                  )}
                </td>
                <td className="px-5 py-4">
                  <div className="flex gap-1.5">
                    <button
                      onClick={() => setModalFor(p)}
                      className="p-2 rounded-lg hover:bg-teal-tint text-sub focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 outline-teal"
                      title="Edit"
                    >
                      <Pencil size={15} />
                    </button>
                    {!p.archived_at && (
                      <button
                        onClick={() => onRemove(p)}
                        className="p-2 rounded-lg hover:bg-red-50 text-sub focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 outline-teal"
                        title="Remove"
                      >
                        <Archive size={15} />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {packages.length === 0 && (
              <tr>
                <td colSpan={5} className="px-5 py-12 text-center text-sm text-sub">
                  No packages yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>

      {modalFor && (
        <PackageFormModal
          initial={modalFor === "new" ? null : modalFor}
          onClose={() => setModalFor(null)}
          onSuccess={(msg) => {
            setModalFor(null);
            showToast(msg);
            router.refresh();
          }}
        />
      )}

      <Toast message={message} />
    </div>
  );
}
