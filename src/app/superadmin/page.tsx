import { requireSuperadmin } from "@/lib/superadmin";
import {
  listAllOrgs,
  getOrgCounts,
  computePlatformStats,
  listPendingUpgradeRequests,
  listRecentReviewedRequests,
  listRecentAuditLog,
  getSignedScreenshotUrl,
} from "@/data/superadmin";
import { SuperadminDashboard } from "./SuperadminDashboard";

export default async function SuperadminPage() {
  await requireSuperadmin();

  const [orgs, orgCounts, pendingRequests, recentReviewed, auditLog] = await Promise.all([
    listAllOrgs(),
    getOrgCounts(),
    listPendingUpgradeRequests(),
    listRecentReviewedRequests(),
    listRecentAuditLog(),
  ]);

  const stats = computePlatformStats(orgs);

  const requestsWithScreenshots = await Promise.all(
    pendingRequests.map(async (r) => ({
      ...r,
      screenshotUrl: r.screenshot_path ? await getSignedScreenshotUrl(r.screenshot_path) : null,
    })),
  );

  return (
    <div className="min-h-screen bg-bg p-6 md:p-10">
      <div className="max-w-6xl mx-auto flex flex-col gap-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">Superadmin</h1>
          <p className="text-sm mt-1 text-sub">Platform overview, upgrade review, and organization management.</p>
        </div>
        <SuperadminDashboard
          orgs={orgs}
          orgCounts={orgCounts}
          stats={stats}
          pendingRequests={requestsWithScreenshots}
          recentReviewed={recentReviewed}
          auditLog={auditLog}
        />
      </div>
    </div>
  );
}
