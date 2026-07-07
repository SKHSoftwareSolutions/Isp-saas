import Link from "next/link";
import { Wifi, Settings, LogOut } from "lucide-react";
import { DesktopNavLinks, MobileNavLinks } from "./NavLinks";
import { TrialBanner } from "./TrialBanner";
import { ImpersonationBanner } from "./ImpersonationBanner";
import { logoutAction } from "@/app/app/actions";
import { getInitials } from "@/lib/format";
import type { PlanStatus } from "@/lib/auth";

type AppShellProps = {
  orgName: string;
  orgCity: string;
  userName: string;
  isOwner: boolean;
  anyRouterOffline: boolean;
  planStatus: PlanStatus;
  trialDaysRemaining: number | null;
  impersonating: boolean;
  children: React.ReactNode;
};

export function AppShell({
  orgName,
  orgCity,
  userName,
  isOwner,
  anyRouterOffline,
  planStatus,
  trialDaysRemaining,
  impersonating,
  children,
}: AppShellProps) {
  return (
    <div className="flex min-h-screen bg-bg">
      <aside className="hidden md:flex flex-col w-60 shrink-0 p-4 gap-1 sticky top-0 h-screen bg-white border-r border-line">
        <div className="flex items-center gap-2.5 px-2 py-3 mb-3">
          <span className="w-9 h-9 rounded-xl flex items-center justify-center text-white bg-teal">
            <Wifi size={18} />
          </span>
          <div>
            <p className="font-display font-bold leading-none text-lg text-ink">Rabta</p>
            <p className="text-[11px] mt-0.5 text-sub">ISP management</p>
          </div>
        </div>

        <DesktopNavLinks anyRouterOffline={anyRouterOffline} />

        <div className="mt-auto flex flex-col gap-1 pt-3 border-t border-line">
          {isOwner && (
            <Link
              href="/app/settings"
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-sub focus-visible:outline focus-visible:outline-2 outline-teal"
            >
              <Settings size={17} /> Settings
            </Link>
          )}
          <div className="flex items-center gap-3 px-3 py-2.5">
            <span className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white bg-teal-dark">
              {getInitials(userName)}
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold truncate text-ink">{userName}</p>
              <p className="text-[11px] truncate text-sub">
                {orgName}, {orgCity}
              </p>
            </div>
            <form action={logoutAction} className="ml-auto shrink-0">
              <button
                type="submit"
                title="Log out"
                className="p-1 rounded text-sub hover:text-red focus-visible:outline focus-visible:outline-2 outline-teal"
              >
                <LogOut size={15} />
              </button>
            </form>
          </div>
        </div>
      </aside>

      <main className="flex-1 min-w-0">
        {impersonating && <ImpersonationBanner orgName={orgName} />}

        <div className="md:hidden flex items-center gap-1 px-3 py-2 overflow-x-auto sticky top-0 z-20 bg-white border-b border-line">
          <span className="w-8 h-8 rounded-lg flex items-center justify-center text-white bg-teal mr-1 shrink-0">
            <Wifi size={15} />
          </span>
          <MobileNavLinks />
        </div>

        <TrialBanner planStatus={planStatus} trialDaysRemaining={trialDaysRemaining} isOwner={isOwner} />

        <div className="px-4 md:px-8 py-6 md:py-8 max-w-6xl mx-auto">{children}</div>
      </main>
    </div>
  );
}
