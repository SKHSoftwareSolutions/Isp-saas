import Link from "next/link";
import { ChevronLeft, Users, Wifi as PackageIcon, CreditCard } from "lucide-react";
import { requireOwner } from "@/lib/auth";
import { getOrganization } from "@/data/organizations";
import { Card } from "@/components/ui/Card";
import { SettingsForms } from "./SettingsForms";
import { PLANS } from "@/lib/plans";

export default async function SettingsPage() {
  const ctx = await requireOwner();
  const org = await getOrganization(ctx.orgId);
  if (!org) return null;

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="font-display text-2xl md:text-3xl font-bold text-ink">Settings</h1>
        <p className="text-sm mt-1 text-sub">Organization profile, billing preferences and team access</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Link href="/app/upgrade">
          <Card className="p-5 flex items-center gap-3 hover:bg-[#FAFCFB] transition-colors">
            <span className="w-10 h-10 rounded-xl flex items-center justify-center bg-teal-tint">
              <CreditCard size={18} className="text-teal" />
            </span>
            <div>
              <p className="font-semibold text-ink">Billing plan</p>
              <p className="text-xs text-sub">
                {ctx.planStatus === "trial"
                  ? "On your free trial"
                  : ctx.planStatus === "trial_expired"
                    ? "Trial ended — upgrade"
                    : `On the ${PLANS[ctx.planStatus as "basic" | "pro"]?.label ?? ctx.planStatus} plan`}
              </p>
            </div>
            <ChevronLeft size={16} className="ml-auto rotate-180 text-sub" />
          </Card>
        </Link>
        <Link href="/app/settings/staff">
          <Card className="p-5 flex items-center gap-3 hover:bg-[#FAFCFB] transition-colors">
            <span className="w-10 h-10 rounded-xl flex items-center justify-center bg-teal-tint">
              <Users size={18} className="text-teal" />
            </span>
            <div>
              <p className="font-semibold text-ink">Staff</p>
              <p className="text-xs text-sub">Invite and manage office staff</p>
            </div>
            <ChevronLeft size={16} className="ml-auto rotate-180 text-sub" />
          </Card>
        </Link>
        <Link href="/app/settings/packages">
          <Card className="p-5 flex items-center gap-3 hover:bg-[#FAFCFB] transition-colors">
            <span className="w-10 h-10 rounded-xl flex items-center justify-center bg-teal-tint">
              <PackageIcon size={18} className="text-teal" />
            </span>
            <div>
              <p className="font-semibold text-ink">Packages</p>
              <p className="text-xs text-sub">Manage your internet plans</p>
            </div>
            <ChevronLeft size={16} className="ml-auto rotate-180 text-sub" />
          </Card>
        </Link>
      </div>

      <SettingsForms org={org} />
    </div>
  );
}
