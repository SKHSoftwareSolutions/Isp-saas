"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Users, Wallet, AlertTriangle, TrendingUp, Search, ShieldAlert, ShieldCheck } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Toast } from "@/components/ui/Toast";
import { useToast } from "@/components/ui/useToast";
import { StatCard } from "@/components/dashboard/StatCard";
import { formatPKR, timeAgo } from "@/lib/format";
import { PLANS } from "@/lib/plans";
import {
  approveUpgradeRequestAction,
  rejectUpgradeRequestAction,
  startImpersonatingAction,
  setOrgPlanDirectAction,
  suspendOrgAction,
  reactivateOrgAction,
} from "./actions";
import type { OrgSummary, UpgradeRequestWithOrg, AuditLogEntry, PlatformStats } from "@/data/superadmin";

type RequestWithScreenshot = UpgradeRequestWithOrg & { screenshotUrl: string | null };

function planStatusLabel(org: OrgSummary): string {
  if (org.plan === "basic" || org.plan === "pro") return PLANS[org.plan].label;
  return new Date(org.trial_ends_at) > new Date() ? "Trial" : "Trial expired";
}

const AUDIT_ACTION_LABEL: Record<string, string> = {
  upgrade_approved: "approved an upgrade for",
  upgrade_rejected: "rejected an upgrade for",
  plan_changed_directly: "changed the plan for",
  org_suspended: "suspended",
  org_reactivated: "reactivated",
  impersonation_started: "started impersonating",
  impersonation_stopped: "stopped impersonating",
};

export function SuperadminDashboard({
  orgs,
  orgCounts,
  stats,
  pendingRequests,
  recentReviewed,
  auditLog,
}: {
  orgs: OrgSummary[];
  orgCounts: Record<string, { clients: number; staff: number }>;
  stats: PlatformStats;
  pendingRequests: RequestWithScreenshot[];
  recentReviewed: UpgradeRequestWithOrg[];
  auditLog: AuditLogEntry[];
}) {
  const router = useRouter();
  const { message, showToast } = useToast();
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [search, setSearch] = useState("");
  const [managingOrgId, setManagingOrgId] = useState<string | null>(null);
  const [suspendReason, setSuspendReason] = useState("");

  const filteredOrgs = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return orgs;
    return orgs.filter((o) => o.name.toLowerCase().includes(q) || o.slug.toLowerCase().includes(q) || o.city.toLowerCase().includes(q));
  }, [orgs, search]);

  const run = async (fn: () => Promise<{ error: string | null; message?: string }>) => {
    const result = await fn();
    showToast(result.error ?? result.message ?? "Done");
    router.refresh();
  };

  const onApprove = async (requestId: string) => {
    setPendingId(requestId);
    await run(() => approveUpgradeRequestAction({ requestId, note: notes[requestId] }));
    setPendingId(null);
  };
  const onReject = async (requestId: string) => {
    setPendingId(requestId);
    await run(() => rejectUpgradeRequestAction({ requestId, note: notes[requestId] }));
    setPendingId(null);
  };
  const onSetPlan = async (orgId: string, plan: "basic" | "pro") => {
    setPendingId(orgId);
    await run(() => setOrgPlanDirectAction({ orgId, plan }));
    setPendingId(null);
  };
  const onSuspend = async (orgId: string) => {
    if (!suspendReason.trim()) {
      showToast("Enter a reason for the suspension.");
      return;
    }
    setPendingId(orgId);
    await run(() => suspendOrgAction({ orgId, reason: suspendReason }));
    setSuspendReason("");
    setManagingOrgId(null);
    setPendingId(null);
  };
  const onReactivate = async (orgId: string) => {
    setPendingId(orgId);
    await run(() => reactivateOrgAction(orgId));
    setPendingId(null);
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <StatCard icon={Wallet} label="MRR" value={formatPKR(stats.mrrPaisa)} hint={`${stats.basic + stats.pro} paying orgs`} />
        <StatCard icon={Users} label="Total orgs" value={String(stats.totalOrgs)} hint={`${stats.newThisWeek} new this week`} />
        <StatCard icon={TrendingUp} label="Active trials" value={String(stats.trialActive)} hint="Full access, not yet paying" />
        <StatCard
          icon={AlertTriangle}
          label="Expired trials"
          value={String(stats.trialExpired)}
          hint="Read-only until upgraded"
          tone={stats.trialExpired > 0 ? "warn" : "default"}
        />
        <StatCard
          icon={ShieldAlert}
          label="Suspended"
          value={String(stats.suspended)}
          hint="Blocked from signing in"
          tone={stats.suspended > 0 ? "warn" : "default"}
        />
      </div>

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
              <div key={r.id} className="px-5 py-4 flex flex-col gap-3">
                <div className="flex flex-wrap items-center gap-4">
                  <div className="flex-1 min-w-[200px]">
                    <p className="text-sm font-semibold text-ink">{r.organizations?.name ?? "Unknown org"}</p>
                    <p className="text-xs text-sub">
                      {PLANS[r.requested_plan as "basic" | "pro"]?.label ?? r.requested_plan} — {formatPKR(r.amount_paisa)} · Ref:{" "}
                      {r.payment_reference} · {timeAgo(r.created_at)}
                    </p>
                  </div>
                  {r.screenshotUrl && (
                    <a href={r.screenshotUrl} target="_blank" rel="noreferrer" className="text-xs font-semibold text-teal underline">
                      View screenshot
                    </a>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    placeholder="Optional note (visible to the ISP owner)"
                    value={notes[r.id] ?? ""}
                    onChange={(e) => setNotes((cur) => ({ ...cur, [r.id]: e.target.value }))}
                    className="flex-1 min-w-[200px] px-3 py-1.5 rounded-lg text-xs border border-line focus:ring-2 focus:ring-teal focus:border-teal outline-none"
                  />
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
        <div className="px-5 py-3 bg-[#FAFCFB] border-b border-line flex items-center justify-between gap-4">
          <h2 className="text-xs font-semibold uppercase text-sub tracking-wide shrink-0">
            All organizations ({filteredOrgs.length})
          </h2>
          <div className="relative w-full max-w-xs">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-sub" />
            <input
              type="text"
              placeholder="Search by name, slug, or city…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 rounded-lg text-xs border border-line focus:ring-2 focus:ring-teal focus:border-teal outline-none bg-white"
            />
          </div>
        </div>
        <div className="divide-y divide-line">
          {filteredOrgs.map((org) => {
            const counts = orgCounts[org.id] ?? { clients: 0, staff: 0 };
            const label = planStatusLabel(org);
            return (
              <div key={org.id} className="px-5 py-4 flex flex-col gap-3">
                <div className="flex items-center gap-4">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-ink truncate">{org.name}</p>
                    <p className="text-xs text-sub tabular-nums">
                      {org.city} · {org.slug} · {counts.clients} clients · {counts.staff} staff · created {timeAgo(org.created_at)}
                    </p>
                  </div>
                  <Badge status={org.suspended ? "Suspended" : label} />
                  <Button type="button" variant="secondary" className="w-fit px-4 text-xs py-1.5" onClick={() => setManagingOrgId(managingOrgId === org.id ? null : org.id)}>
                    Manage
                  </Button>
                  <form action={startImpersonatingAction.bind(null, org.id)}>
                    <Button type="submit" variant="secondary" className="w-fit px-4 text-xs py-1.5">
                      Impersonate
                    </Button>
                  </form>
                </div>

                {managingOrgId === org.id && (
                  <div className="rounded-xl p-4 bg-teal-tint flex flex-col gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-teal-dark mr-1">Set plan:</span>
                      {(["basic", "pro"] as const).map((tier) => (
                        <button
                          key={tier}
                          type="button"
                          onClick={() => onSetPlan(org.id, tier)}
                          disabled={pendingId === org.id}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 outline-teal ${
                            org.plan === tier ? "bg-teal text-white" : "bg-white text-teal-dark border border-line"
                          }`}
                        >
                          {PLANS[tier].label}
                        </button>
                      ))}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {org.suspended ? (
                        <button
                          type="button"
                          onClick={() => onReactivate(org.id)}
                          disabled={pendingId === org.id}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-green-bg text-green hover:bg-green-100 transition-colors disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 outline-teal"
                        >
                          <ShieldCheck size={13} /> Reactivate
                        </button>
                      ) : (
                        <>
                          <input
                            type="text"
                            placeholder="Reason for suspension"
                            value={suspendReason}
                            onChange={(e) => setSuspendReason(e.target.value)}
                            className="flex-1 min-w-[180px] px-3 py-1.5 rounded-lg text-xs border border-line focus:ring-2 focus:ring-teal focus:border-teal outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => onSuspend(org.id)}
                            disabled={pendingId === org.id}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-red-bg text-red hover:bg-red-100 transition-colors disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 outline-teal"
                          >
                            <ShieldAlert size={13} /> Suspend
                          </button>
                        </>
                      )}
                    </div>
                    {org.suspended && org.suspended_reason && (
                      <p className="text-xs text-teal-dark">Reason: {org.suspended_reason}</p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
          {filteredOrgs.length === 0 && <p className="px-5 py-6 text-sm text-sub">No organizations match &quot;{search}&quot;.</p>}
        </div>
      </Card>

      {recentReviewed.length > 0 && (
        <Card className="overflow-hidden">
          <div className="px-5 py-3 bg-[#FAFCFB] border-b border-line">
            <h2 className="text-xs font-semibold uppercase text-sub tracking-wide">Recently reviewed requests</h2>
          </div>
          <div className="divide-y divide-line">
            {recentReviewed.map((r) => (
              <div key={r.id} className="px-5 py-3 flex items-center gap-4">
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-ink truncate">
                    {r.organizations?.name ?? "Unknown org"} — {PLANS[r.requested_plan as "basic" | "pro"]?.label ?? r.requested_plan}
                  </p>
                  <p className="text-xs text-sub">{r.reviewed_at ? timeAgo(r.reviewed_at) : ""}{r.reviewer_note ? ` · ${r.reviewer_note}` : ""}</p>
                </div>
                <Badge status={r.status === "approved" ? "Approved" : "Rejected"} />
              </div>
            ))}
          </div>
        </Card>
      )}

      {auditLog.length > 0 && (
        <Card className="overflow-hidden">
          <div className="px-5 py-3 bg-[#FAFCFB] border-b border-line">
            <h2 className="text-xs font-semibold uppercase text-sub tracking-wide">Recent admin activity</h2>
          </div>
          <div className="divide-y divide-line">
            {auditLog.map((entry) => (
              <div key={entry.id} className="px-5 py-2.5 text-xs text-sub">
                <span className="font-semibold text-ink">{entry.admin_email}</span>{" "}
                {AUDIT_ACTION_LABEL[entry.action] ?? entry.action}{" "}
                <span className="font-semibold text-ink">{entry.organizations?.name ?? "an organization"}</span>
                {entry.detail && ` — ${entry.detail}`} · {timeAgo(entry.created_at)}
              </div>
            ))}
          </div>
        </Card>
      )}

      <Toast message={message} />
    </div>
  );
}
