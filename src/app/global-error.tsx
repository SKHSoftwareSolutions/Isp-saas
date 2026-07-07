"use client";

import { useEffect } from "react";
import { Bricolage_Grotesque, Instrument_Sans } from "next/font/google";
import "./globals.css";

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const instrumentSans = Instrument_Sans({
  variable: "--font-instrument",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export default function GlobalError({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  useEffect(() => {
    console.error(JSON.stringify({ level: "error", event: "unhandled_root_error", digest: error.digest, message: error.message }));
  }, [error]);

  return (
    <html lang="en" className={`${bricolage.variable} ${instrumentSans.variable} h-full antialiased`}>
      <body className="min-h-full flex items-center justify-center p-6 bg-bg text-ink font-body">
        <div className="max-w-md w-full rounded-2xl border border-line bg-card shadow-[0_1px_3px_rgba(18,36,33,0.05)] p-8 text-center flex flex-col items-center gap-4">
          <span className="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl font-bold bg-red-bg text-red">
            !
          </span>
          <div>
            <h1 className="font-display text-xl font-bold text-ink">Rabta hit a snag</h1>
            <p className="text-sm mt-1.5 text-sub">
              Something went badly wrong loading the app. Try reloading the page.
            </p>
            {error.digest && <p className="text-xs mt-2 text-sub">Reference: {error.digest}</p>}
          </div>
          <button
            type="button"
            onClick={() => unstable_retry()}
            className="w-full py-2.5 rounded-xl text-sm font-semibold text-white bg-teal hover:opacity-90 transition-opacity focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 outline-teal"
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
