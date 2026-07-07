"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { UserPlus, LogOut } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Field } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { Toast } from "@/components/ui/Toast";
import { ErrorOrUpgrade } from "@/components/ui/ErrorOrUpgrade";
import { useToast } from "@/components/ui/useToast";
import { inputClass } from "@/components/ui/input-styles";
import { inviteStaffSchema } from "@/lib/validators/settings";
import { inviteStaffAction, removeStaffAction } from "./actions";
import type { StaffMember } from "@/data/staff";

export function StaffManager({ staff, ownerUserId }: { staff: StaffMember[]; ownerUserId: string }) {
  const router = useRouter();
  const { message, showToast } = useToast();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const onInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = inviteStaffSchema.safeParse({ email });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Enter a valid email.");
      return;
    }
    setError(null);
    setPending(true);
    const result = await inviteStaffAction(parsed.data);
    setPending(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    setEmail("");
    showToast(result.message ?? "Invited");
    router.refresh();
  };

  const onRemove = async (userId: string) => {
    if (!confirm("Remove this staff member's access?")) return;
    const result = await removeStaffAction(userId);
    if (result.error) showToast(result.error);
    else showToast(result.message ?? "Removed");
    router.refresh();
  };

  return (
    <div className="flex flex-col gap-5">
      <Card className="p-6">
        <h2 className="font-display font-semibold text-ink mb-1">Invite staff</h2>
        <p className="text-xs text-sub mb-4">
          They&apos;ll get an email to set a password. Staff can see clients, billing and network — everything except settings.
        </p>
        <form onSubmit={onInvite} className="flex flex-col sm:flex-row gap-3 items-start sm:items-end max-w-lg">
          <div className="flex-1 w-full">
            <Field label="Email">
              <input
                type="email"
                className={inputClass}
                placeholder="staff@yourisp.pk"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </Field>
          </div>
          <Button type="submit" disabled={pending} className="sm:w-fit sm:px-6">
            <span className="inline-flex items-center gap-2">
              <UserPlus size={15} /> {pending ? "Inviting…" : "Invite"}
            </span>
          </Button>
        </form>
        <div className="mt-2">
          <ErrorOrUpgrade error={error} />
        </div>
      </Card>

      <Card className="overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-[#FAFCFB] border-b border-line">
              {["Email", "Role", "Joined", "Actions"].map((h) => (
                <th key={h} className="text-left px-5 py-3.5 text-xs font-semibold uppercase text-sub tracking-wide">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {staff.map((s) => (
              <tr key={s.userId} className="border-b border-line">
                <td className="px-5 py-4 font-semibold text-ink">{s.email ?? "—"}</td>
                <td className="px-5 py-4 text-sub capitalize">{s.role}</td>
                <td className="px-5 py-4 tabular-nums text-sub">
                  {new Date(s.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                </td>
                <td className="px-5 py-4">
                  {s.userId !== ownerUserId && (
                    <button
                      onClick={() => onRemove(s.userId)}
                      className="p-2 rounded-lg hover:bg-red-50 text-red focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 outline-teal"
                      title="Remove access"
                    >
                      <LogOut size={15} />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Toast message={message} />
    </div>
  );
}
