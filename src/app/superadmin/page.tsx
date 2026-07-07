import { requireSuperadmin } from "@/lib/superadmin";
import { listAllOrgs, listPendingUpgradeRequests, getSignedScreenshotUrl } from "@/data/superadmin";
import { SuperadminDashboard } from "./SuperadminDashboard";

export default async function SuperadminPage() {
  await requireSuperadmin();

  const [orgs, pendingRequests] = await Promise.all([listAllOrgs(), listPendingUpgradeRequests()]);

  const requestsWithScreenshots = await Promise.all(
    pendingRequests.map(async (r) => ({
      ...r,
      screenshotUrl: r.screenshot_path ? await getSignedScreenshotUrl(r.screenshot_path) : null,
    })),
  );

  return (
    <div className="min-h-screen bg-bg p-6 md:p-10">
      <div className="max-w-5xl mx-auto flex flex-col gap-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">Superadmin</h1>
          <p className="text-sm mt-1 text-sub">Review upgrade requests and browse organizations.</p>
        </div>
        <SuperadminDashboard orgs={orgs} pendingRequests={requestsWithScreenshots} />
      </div>
    </div>
  );
}
