import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { requireOwner } from "@/lib/auth";
import { listStaff } from "@/data/staff";
import { StaffManager } from "./StaffManager";

export default async function StaffSettingsPage() {
  const ctx = await requireOwner();
  const staff = await listStaff(ctx.orgId);

  return (
    <div className="flex flex-col gap-5">
      <Link href="/app/settings" className="inline-flex items-center gap-1.5 text-sm font-medium self-start text-teal">
        <ChevronLeft size={16} /> Back to settings
      </Link>
      <div>
        <h1 className="font-display text-2xl md:text-3xl font-bold text-ink">Staff</h1>
        <p className="text-sm mt-1 text-sub">Invite office staff and manage their access</p>
      </div>
      <StaffManager staff={staff} ownerUserId={ctx.user.id} />
    </div>
  );
}
