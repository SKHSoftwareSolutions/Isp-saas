import Link from "next/link";
import { isPlanLimitError, planLimitMessage } from "@/lib/plan";

/** Drop-in replacement for a plain error paragraph — renders plan-limit errors as an upgrade prompt instead of a generic red error. */
export function ErrorOrUpgrade({ error }: { error: string | null | undefined }) {
  if (!error) return null;

  if (isPlanLimitError(error)) {
    return (
      <div className="rounded-xl px-3.5 py-2.5 text-xs flex items-center justify-between gap-3 bg-amber-bg text-amber">
        <span>{planLimitMessage(error)}</span>
        <Link href="/app/upgrade" className="font-semibold underline shrink-0">
          Upgrade
        </Link>
      </div>
    );
  }

  return <p className="text-xs text-red">{error}</p>;
}
