const STATUS_STYLES: Record<string, { bg: string; fg: string; dot: string }> = {
  Active: { bg: "bg-green-bg", fg: "text-green", dot: "bg-green" },
  Paid: { bg: "bg-green-bg", fg: "text-green", dot: "bg-green" },
  Partial: { bg: "bg-blue-bg", fg: "text-blue", dot: "bg-blue" },
  Overdue: { bg: "bg-amber-bg", fg: "text-amber", dot: "bg-amber" },
  Unpaid: { bg: "bg-[#EEF2F1]", fg: "text-sub", dot: "bg-sub" },
  Suspended: { bg: "bg-red-bg", fg: "text-red", dot: "bg-red" },
  Pending: { bg: "bg-amber-bg", fg: "text-amber", dot: "bg-amber" },
  Approved: { bg: "bg-green-bg", fg: "text-green", dot: "bg-green" },
  Rejected: { bg: "bg-red-bg", fg: "text-red", dot: "bg-red" },
  Trial: { bg: "bg-blue-bg", fg: "text-blue", dot: "bg-blue" },
  "Trial expired": { bg: "bg-red-bg", fg: "text-red", dot: "bg-red" },
  Basic: { bg: "bg-[#EEF2F1]", fg: "text-sub", dot: "bg-sub" },
  Pro: { bg: "bg-green-bg", fg: "text-green", dot: "bg-green" },
};

export function Badge({ status }: { status: string }) {
  const s = STATUS_STYLES[status] ?? STATUS_STYLES.Unpaid;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${s.bg} ${s.fg}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
      {status}
    </span>
  );
}
