import Link from "next/link";
import { Compass } from "lucide-react";
import { Button } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <div className="min-h-[70vh] flex items-center justify-center p-6">
      <div className="max-w-md w-full rounded-2xl border border-line bg-card shadow-[0_1px_3px_rgba(18,36,33,0.05)] p-8 text-center flex flex-col items-center gap-4">
        <span className="w-14 h-14 rounded-2xl flex items-center justify-center bg-teal-tint text-teal-dark">
          <Compass size={26} />
        </span>
        <div>
          <h1 className="font-display text-xl font-bold text-ink">Page not found</h1>
          <p className="text-sm mt-1.5 text-sub">
            The page you&apos;re looking for doesn&apos;t exist or may have moved.
          </p>
        </div>
        <Link href="/" className="w-full">
          <Button className="w-full">Back to Rabta</Button>
        </Link>
      </div>
    </div>
  );
}
