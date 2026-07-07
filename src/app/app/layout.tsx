import { requireSessionOrgContext } from "@/lib/auth";
import { listRouters } from "@/data/routers";
import { AppShell } from "@/components/app/AppShell";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const ctx = await requireSessionOrgContext();
  const routers = await listRouters();
  const anyRouterOffline = routers.some((r) => !r.online);
  const userName = ctx.user.fullName ?? ctx.user.email ?? "Owner";

  return (
    <AppShell
      orgName={ctx.org.name}
      orgCity={ctx.org.city}
      userName={userName}
      isOwner={ctx.role === "owner"}
      anyRouterOffline={anyRouterOffline}
      planStatus={ctx.planStatus}
      trialDaysRemaining={ctx.trialDaysRemaining}
      impersonating={ctx.impersonating}
    >
      {children}
    </AppShell>
  );
}
