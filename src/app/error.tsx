"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/Button";

export default function Error({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  useEffect(() => {
    console.error(JSON.stringify({ level: "error", event: "unhandled_render_error", digest: error.digest, message: error.message }));
  }, [error]);

  return (
    <div className="min-h-[70vh] flex items-center justify-center p-6">
      <div className="max-w-md w-full rounded-2xl border border-line bg-card shadow-[0_1px_3px_rgba(18,36,33,0.05)] p-8 text-center flex flex-col items-center gap-4">
        <span className="w-14 h-14 rounded-2xl flex items-center justify-center bg-red-bg text-red">
          <AlertTriangle size={26} />
        </span>
        <div>
          <h1 className="font-display text-xl font-bold text-ink">Something went wrong</h1>
          <p className="text-sm mt-1.5 text-sub">
            That wasn&apos;t supposed to happen. Try again, and if it keeps failing, let us know.
          </p>
          {error.digest && <p className="text-xs mt-2 text-sub">Reference: {error.digest}</p>}
        </div>
        <div className="flex gap-3 w-full mt-2">
          <Link href="/app" className="flex-1">
            <Button variant="secondary" className="w-full">
              Go to dashboard
            </Button>
          </Link>
          <Button className="flex-1" onClick={() => unstable_retry()}>
            Try again
          </Button>
        </div>
      </div>
    </div>
  );
}
