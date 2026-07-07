import { CheckCircle2, Banknote, Send, AlertTriangle, UserCheck, type LucideIcon } from "lucide-react";
import type { ActivityType } from "@/data/activity";

const MAP: Record<ActivityType, { Icon: LucideIcon; bg: string; fg: string }> = {
  paid: { Icon: CheckCircle2, bg: "bg-green-bg", fg: "text-green" },
  partial: { Icon: Banknote, bg: "bg-blue-bg", fg: "text-blue" },
  remind: { Icon: Send, bg: "bg-teal-tint", fg: "text-teal" },
  suspend: { Icon: AlertTriangle, bg: "bg-red-bg", fg: "text-red" },
  new: { Icon: UserCheck, bg: "bg-teal-tint", fg: "text-teal" },
};

export function ActivityIcon({ type }: { type: ActivityType }) {
  const { Icon, bg, fg } = MAP[type];
  return (
    <span className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${bg}`}>
      <Icon size={15} className={fg} />
    </span>
  );
}
