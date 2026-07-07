import { ShieldAlert } from "lucide-react";
import { stopImpersonatingAction } from "@/app/app/actions";

export function ImpersonationBanner({ orgName }: { orgName: string }) {
  return (
    <div className="sticky top-0 z-30 px-4 py-2.5 flex items-center justify-center gap-3 bg-ink text-white text-sm">
      <ShieldAlert size={16} className="shrink-0" />
      <span>
        You&apos;re viewing <b>{orgName}</b>&apos;s account as a superadmin, for support.
      </span>
      <form action={stopImpersonatingAction}>
        <button
          type="submit"
          className="font-semibold underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 outline-white"
        >
          Stop impersonating
        </button>
      </form>
    </div>
  );
}
