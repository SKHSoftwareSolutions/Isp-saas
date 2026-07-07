import Link from "next/link";
import { AlertTriangle, Clock } from "lucide-react";
import type { PlanStatus } from "@/lib/auth";

export function TrialBanner({
  planStatus,
  trialDaysRemaining,
  isOwner,
}: {
  planStatus: PlanStatus;
  trialDaysRemaining: number | null;
  isOwner: boolean;
}) {
  if (planStatus === "basic" || planStatus === "pro") return null;

  if (planStatus === "trial_expired") {
    return (
      <div className="px-4 md:px-8 pt-4">
        <div className="rounded-xl px-4 py-3 flex items-center gap-3 bg-red-bg text-red">
          <AlertTriangle size={16} className="shrink-0" />
          <p className="text-sm font-medium flex-1">
            Your 14-day trial has ended. You can still view your data and record payments, but adding new clients
            or staff is paused until you upgrade.
          </p>
          {isOwner && (
            <Link
              href="/app/upgrade"
              className="text-sm font-semibold px-3 py-1.5 rounded-lg bg-white text-red shrink-0 hover:opacity-90 transition-opacity focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 outline-teal"
            >
              Upgrade
            </Link>
          )}
        </div>
      </div>
    );
  }

  // Only nag once the trial is getting close to over — no need to remind
  // someone on day 1 that they're "on a trial".
  if (trialDaysRemaining === null || trialDaysRemaining > 5) return null;

  return (
    <div className="px-4 md:px-8 pt-4">
      <div className="rounded-xl px-4 py-3 flex items-center gap-3 bg-amber-bg text-amber">
        <Clock size={16} className="shrink-0" />
        <p className="text-sm font-medium flex-1">
          {trialDaysRemaining === 0
            ? "Your trial ends today."
            : `${trialDaysRemaining} day${trialDaysRemaining === 1 ? "" : "s"} left in your trial.`}{" "}
          Upgrade to keep full access without interruption.
        </p>
        {isOwner && (
          <Link
            href="/app/upgrade"
            className="text-sm font-semibold px-3 py-1.5 rounded-lg bg-white text-amber shrink-0 hover:opacity-90 transition-opacity focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 outline-teal"
          >
            Upgrade
          </Link>
        )}
      </div>
    </div>
  );
}
