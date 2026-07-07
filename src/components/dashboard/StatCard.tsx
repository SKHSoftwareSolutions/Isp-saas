import type { LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/Card";

export function StatCard({
  icon: Icon,
  label,
  value,
  hint,
  tone = "default",
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  hint: string;
  tone?: "default" | "warn";
}) {
  return (
    <Card className="p-5 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase text-sub tracking-wide">{label}</span>
        <span
          className={`w-8 h-8 rounded-lg flex items-center justify-center ${tone === "warn" ? "bg-amber-bg" : "bg-teal-tint"}`}
        >
          <Icon size={16} className={tone === "warn" ? "text-amber" : "text-teal"} />
        </span>
      </div>
      <div>
        <div className="text-2xl font-bold font-display tabular-nums text-ink">{value}</div>
        <div className="text-xs mt-1 text-sub">{hint}</div>
      </div>
    </Card>
  );
}
