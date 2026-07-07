import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { requireOwner } from "@/lib/auth";
import { listPackages } from "@/data/packages";
import { PackagesManager } from "./PackagesManager";

export default async function PackagesSettingsPage() {
  await requireOwner();
  const packages = await listPackages(true);

  return (
    <div className="flex flex-col gap-5">
      <Link href="/app/settings" className="inline-flex items-center gap-1.5 text-sm font-medium self-start text-teal">
        <ChevronLeft size={16} /> Back to settings
      </Link>
      <div>
        <h1 className="font-display text-2xl md:text-3xl font-bold text-ink">Packages</h1>
        <p className="text-sm mt-1 text-sub">Manage the internet plans you offer clients</p>
      </div>
      <PackagesManager packages={packages} />
    </div>
  );
}
