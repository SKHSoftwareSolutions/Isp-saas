import Link from "next/link";
import { Users, Wallet, AlertTriangle, CalendarClock, TrendingUp, ChevronLeft } from "lucide-react";
import { requireSessionOrgContext } from "@/lib/auth";
import { listClients } from "@/data/clients";
import { listInvoiceBalances } from "@/data/invoices";
import { listRecentActivity } from "@/data/activity";
import { listPaymentsSince } from "@/data/payments";
import { Card } from "@/components/ui/Card";
import { StatCard } from "@/components/dashboard/StatCard";
import { RevenueChart, type RevenuePoint } from "@/components/dashboard/RevenueChart";
import { ActivityIcon } from "@/components/dashboard/ActivityIcon";
import { formatPKR, timeAgo } from "@/lib/format";

function monthlyRevenueBuckets(payments: { paid_at: string; amount_paisa: number }[]): RevenuePoint[] {
  const now = new Date();
  const buckets: (RevenuePoint & { year: number; month: number })[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    buckets.push({
      label: d.toLocaleDateString("en-US", { month: "short" }),
      totalPaisa: 0,
      year: d.getFullYear(),
      month: d.getMonth(),
    });
  }
  for (const p of payments) {
    const d = new Date(p.paid_at);
    const bucket = buckets.find((b) => b.year === d.getFullYear() && b.month === d.getMonth());
    if (bucket) bucket.totalPaisa += p.amount_paisa;
  }
  return buckets.map(({ label, totalPaisa }) => ({ label, totalPaisa }));
}

export default async function AppHomePage() {
  const ctx = await requireSessionOrgContext();
  const clients = await listClients();

  if (clients.length === 0) {
    return (
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-ink">Overview</h1>
          <p className="text-sm mt-1 text-sub">Everything happening in your network today</p>
        </div>

        <Card className="p-8 flex flex-col items-center text-center gap-4">
          <span className="w-14 h-14 rounded-2xl flex items-center justify-center text-white font-display font-bold text-xl bg-teal">
            {ctx.org.name.slice(0, 1).toUpperCase()}
          </span>
          <div>
            <h2 className="font-display text-lg font-bold text-ink">Welcome to Rabta</h2>
            <p className="text-sm mt-1 max-w-md text-sub">
              {ctx.org.name} is set up and your 14-day trial has started. Add your first client — under
              a minute.
            </p>
          </div>
          <button
            type="button"
            className="mt-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-teal hover:opacity-90 transition-opacity focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 outline-teal"
          >
            Add your first client
          </button>
        </Card>
      </div>
    );
  }

  const now = new Date();
  const sinceDate = new Date(now.getFullYear(), now.getMonth() - 5, 1);
  const [invoiceBalances, activity, payments] = await Promise.all([
    listInvoiceBalances(),
    listRecentActivity(7),
    listPaymentsSince(sinceDate.toISOString()),
  ]);

  const revenue = monthlyRevenueBuckets(payments);
  const collectedThisMonth = revenue[revenue.length - 1]?.totalPaisa ?? 0;
  const firstBucket = revenue[0]?.totalPaisa ?? 0;
  const trendPct = firstBucket > 0 ? Math.round(((collectedThisMonth - firstBucket) / firstBucket) * 100) : null;

  const pendingInvoices = invoiceBalances.filter((i) => i.balancePaisa > 0);
  const pendingPaisa = pendingInvoices.reduce((sum, i) => sum + i.balancePaisa, 0);
  const overdueCount = invoiceBalances.filter((i) => i.status === "overdue").length;

  const weekFromNow = new Date(now);
  weekFromNow.setDate(weekFromNow.getDate() + 7);
  const dueThisWeek = pendingInvoices.filter((i) => {
    const due = new Date(i.dueDate);
    return due >= now && due <= weekFromNow;
  }).length;

  const activeClients = clients.filter((c) => c.status === "active").length;

  const weekday = now.toLocaleDateString("en-US", { weekday: "long" });
  const month = now.toLocaleDateString("en-US", { month: "long" });
  const formattedDate = `${weekday}, ${now.getDate()} ${month} ${now.getFullYear()}`;
  const ownerFirstName = (ctx.user.fullName ?? "").split(" ")[0] || null;

  return (
    <div className="flex flex-col gap-6">
      <div className="rounded-2xl p-6 md:p-8 text-white relative overflow-hidden bg-[linear-gradient(120deg,#0A453F_0%,#0E5E56_70%)]">
        <div className="absolute -right-10 -top-10 w-56 h-56 rounded-full opacity-10 bg-white" />
        <div className="absolute -right-2 top-16 w-32 h-32 rounded-full opacity-10 bg-white" />
        <p className="text-sm opacity-80 font-body">
          {ownerFirstName ? `Assalam-o-Alaikum, ${ownerFirstName} · ` : ""}
          {formattedDate}
        </p>
        <h1 className="mt-2 text-2xl md:text-[28px] leading-snug font-semibold max-w-2xl font-display">
          You&apos;ve collected <span className="tabular-nums">{formatPKR(collectedThisMonth)}</span> so far this
          month. {formatPKR(pendingPaisa)} is still pending across {pendingInvoices.length} invoices.
        </h1>
        <Link
          href="/app/clients?filter=overdue"
          className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-white text-teal-dark transition-transform hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
        >
          Review overdue clients <ChevronLeft size={15} className="rotate-180" />
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard icon={Users} label="Active clients" value={String(activeClients)} hint={`${clients.length} total clients`} />
        <StatCard
          icon={Wallet}
          label="Collected this month"
          value={formatPKR(collectedThisMonth)}
          hint="This month's collections so far"
        />
        <StatCard
          icon={AlertTriangle}
          label="Pending amount"
          value={formatPKR(pendingPaisa)}
          hint={`${overdueCount} invoice${overdueCount === 1 ? "" : "s"} overdue`}
          tone="warn"
        />
        <StatCard
          icon={CalendarClock}
          label="Due this week"
          value={String(dueThisWeek)}
          hint="Invoices due in the next 7 days"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <Card className="p-6 lg:col-span-3">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-semibold text-base font-display text-ink">Revenue trend</h2>
              <p className="text-xs mt-0.5 text-sub">Last 6 months · collections in PKR</p>
            </div>
            {trendPct !== null && (
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full ${
                  trendPct >= 0 ? "bg-green-bg text-green" : "bg-red-bg text-red"
                }`}
              >
                <TrendingUp size={13} /> {trendPct >= 0 ? "+" : ""}
                {trendPct}% vs {revenue[0].label}
              </span>
            )}
          </div>
          <RevenueChart data={revenue} />
        </Card>

        <Card className="p-6 lg:col-span-2">
          <h2 className="font-semibold text-base mb-1 font-display text-ink">Recent activity</h2>
          <p className="text-xs mb-4 text-sub">Payments, reminders and connection changes</p>
          {activity.length === 0 ? (
            <p className="text-sm text-sub">Nothing yet — activity will show up here as you use Rabta.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-line">
              {activity.map((a) => (
                <li key={a.id} className="flex gap-3 py-3">
                  <ActivityIcon type={a.type} />
                  <div className="min-w-0">
                    <p className="text-sm leading-snug text-ink">{a.message}</p>
                    <p className="text-xs mt-0.5 text-sub">{timeAgo(a.created_at)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
