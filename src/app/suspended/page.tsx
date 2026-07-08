import { redirect } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { getSessionOrgContext } from "@/lib/auth";
import { logoutAction } from "@/app/app/actions";

export default async function SuspendedPage() {
  const ctx = await getSessionOrgContext();
  if (!ctx) redirect("/login");
  if (!ctx.org.suspended) redirect("/app");

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-bg">
      <div className="max-w-md w-full rounded-2xl border border-line bg-card shadow-[0_1px_3px_rgba(18,36,33,0.05)] p-8 text-center flex flex-col items-center gap-4">
        <span className="w-14 h-14 rounded-2xl flex items-center justify-center bg-red-bg text-red">
          <ShieldAlert size={26} />
        </span>
        <div>
          <h1 className="font-display text-xl font-bold text-ink">Account suspended</h1>
          <p className="text-sm mt-1.5 text-sub">
            {ctx.org.name} has been suspended.{" "}
            {ctx.org.suspended_reason ? ctx.org.suspended_reason : "Contact support for details."}
          </p>
        </div>
        <form action={logoutAction}>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-teal hover:opacity-90 transition-opacity focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 outline-teal"
          >
            Sign out
          </button>
        </form>
      </div>
    </div>
  );
}
