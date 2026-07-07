"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Toast } from "@/components/ui/Toast";
import { useToast } from "@/components/ui/useToast";
import { formatPKR, timeAgo } from "@/lib/format";
import { PLANS } from "@/lib/plans";
import { approveUpgradeRequestAction, rejectUpgradeRequestAction, startImpersonatingAction } from "./actions";
import type { OrgSummary, UpgradeRequestWithOrg } from "@/data/superadmin";

type RequestWithScreenshot = UpgradeRequestWithOrg & { screenshotUrl: string | null };

function planStatusLabel(org: OrgSummary): string {
  if (org.plan === "basic" || org.plan === "pro") return PLANS[org.plan].label;
  return new Date(org.trial_ends_at) > new Date() ? "Trial" : "Trial expired";
}

export function SuperadminDashboard({
  orgs,
  pendingRequests,
}: {
  orgs: OrgSummary[];
  pendingRequests: RequestWithScreenshot[];
}) {
  const router = useRouter();
  const { message, showToast } = useToast();
  const [pendingId, setPendingId] = useState<string | null>(null);

  const onApprove = async (requestId: string) => {
    setPendingId(requestId);
    const result = await approveUpgradeRequestAction({ requestId });
    setPendingId(null);
    showToast(result.error ?? result.message ?? "Done");
    router.refresh();
  };

  const onReject = async (requestId: string) => {
    setPendingId(requestId);
    const result = await rejectUpgradeRequestAction({ requestId });
    setPendingId(null);
    showToast(result.error ?? result.message ?? "Done");
    router.refresh();
  };

  return (
    <div className="flex flex-col gap-6">
      <Card className="overflow-hidden">
        <div className="px-5 py-3 bg-[#FAFCFB] border-b border-line">
          <h2 className="text-xs font-semibold uppercase text-sub tracking-wide">
            Pending upgrade requests ({pendingRequests.length})
          </h2>
        </div>
        {pendingRequests.length === 0 ? (
          <p className="px-5 py-6 text-sm text-sub">No pending requests.</p>
        ) : (
          <div className="divide-y divide-line">
            {pendingRequests.map((r) => (
              <div key={r.id} className="px-5 py-4 flex flex-wrap items-center gap-4">
                <div className="flex-1 min-w-[200px]">
                  <p className="text-sm font-semibold text-ink">{r.organizations?.name ?? "Unknown org"}</p>
                  <p className="text-xs text-sub">
                    {PLANS[r.requested_plan as "basic" | "pro"]?.label ?? r.requested_plan} — {formatPKR(r.amount_paisa)} · Ref:{" "}
                    {r.payment_reference} · {timeAgo(r.created_at)}
                  </p>
                </div>
                {r.screenshotUrl && (
                  <a
                    href={r.screenshotUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-semibold text-teal underline"
                  >
                    View screenshot
                  </a>
                )}
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => onApprove(r.id)}
                    disabled={pendingId === r.id}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-green-bg text-green hover:bg-green-100 transition-colors disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 outline-teal"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => onReject(r.id)}
                    disabled={pendingId === r.id}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-red-bg text-red hover:bg-red-100 transition-colors disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 outline-teal"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card className="overflow-hidden">
        <div className="px-5 py-3 bg-[#FAFCFB] border-b border-line">
          <h2 className="text-xs font-semibold uppercase text-sub tracking-wide">All organizations ({orgs.length})</h2>
        </div>
        <div className="divide-y divide-line">
          {orgs.map((org) => (
            <div key={org.id} className="px-5 py-4 flex items-center gap-4">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-ink truncate">{org.name}</p>
                <p className="text-xs text-sub">
                  {org.city} · {org.slug} · created {timeAgo(org.created_at)}
                </p>
              </div>
              <Badge status={planStatusLabel(org)} />
              <form action={startImpersonatingAction.bind(null, org.id)}>
                <Button type="submit" variant="secondary" className="w-fit px-4 text-xs py-1.5">
                  Impersonate
                </Button>
              </form>
            </div>
          ))}
        </div>
      </Card>

      <Toast message={message} />
    </div>
  );
}
