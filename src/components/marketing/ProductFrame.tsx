import { Wallet, AlertTriangle, Users, CheckCircle2 } from "lucide-react";

/** A simplified, illustrative recreation of the app's dashboard — not a screenshot — used for landing-page "product frame" sections. */
export function ProductFrame() {
  return (
    <div className="rounded-2xl bg-white border border-line shadow-[0_20px_60px_rgba(18,36,33,0.12)] p-4 md:p-6 max-w-xl mx-auto">
      <div className="flex items-center gap-2 mb-4">
        <span className="w-2.5 h-2.5 rounded-full bg-red-bg" />
        <span className="w-2.5 h-2.5 rounded-full bg-amber-bg" />
        <span className="w-2.5 h-2.5 rounded-full bg-green-bg" />
        <span className="ml-3 text-xs text-sub font-body">Rabta — Overview</span>
      </div>

      <div className="rounded-xl p-4 mb-4 text-white bg-[linear-gradient(120deg,#0A453F_0%,#0E5E56_70%)]">
        <p className="text-xs opacity-80">Assalam-o-Alaikum, Imran</p>
        <p className="text-sm font-semibold mt-1 font-display">
          You&apos;ve collected <span className="tabular-nums">Rs 412,500</span> so far this month.
        </p>
      </div>

      <div className="grid grid-cols-3 gap-2 mb-4">
        <div className="rounded-lg border border-line p-2.5">
          <Users size={14} className="text-teal mb-1" />
          <p className="text-sm font-bold font-display tabular-nums text-ink">318</p>
          <p className="text-[10px] text-sub">Active</p>
        </div>
        <div className="rounded-lg border border-line p-2.5">
          <Wallet size={14} className="text-teal mb-1" />
          <p className="text-sm font-bold font-display tabular-nums text-ink">Rs 412K</p>
          <p className="text-[10px] text-sub">Collected</p>
        </div>
        <div className="rounded-lg border border-line p-2.5">
          <AlertTriangle size={14} className="text-amber mb-1" />
          <p className="text-sm font-bold font-display tabular-nums text-ink">Rs 38K</p>
          <p className="text-[10px] text-sub">Pending</p>
        </div>
      </div>

      <div className="flex flex-col divide-y divide-line rounded-lg border border-line overflow-hidden">
        {[
          { name: "Ahmed Raza", status: "Paid", tone: "text-green", bg: "bg-green-bg" },
          { name: "Bilal Khan", status: "Partial", tone: "text-blue", bg: "bg-blue-bg" },
          { name: "Ayesha Siddiqui", status: "Overdue", tone: "text-amber", bg: "bg-amber-bg" },
        ].map((row) => (
          <div key={row.name} className="flex items-center justify-between px-3 py-2 text-xs">
            <span className="text-ink font-medium">{row.name}</span>
            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-semibold ${row.bg} ${row.tone}`}>
              <CheckCircle2 size={10} /> {row.status}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
