import { listInvoiceBalancesWithClient, type InvoiceListFilter } from "@/data/invoices";
import { Card } from "@/components/ui/Card";
import { FilterChips } from "@/components/ui/FilterChips";
import { formatPKR } from "@/lib/format";
import { BillingTable } from "./BillingTable";
import { GenerateInvoicesButton } from "./GenerateInvoicesButton";

const FILTERS: { label: string; value: InvoiceListFilter }[] = [
  { label: "All", value: "all" },
  { label: "Paid", value: "paid" },
  { label: "Partial", value: "partial" },
  { label: "Unpaid", value: "unpaid" },
  { label: "Overdue", value: "overdue" },
];

export default async function BillingPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const filterParam = typeof sp.filter === "string" ? sp.filter : "all";
  const filter: InvoiceListFilter = (["all", "paid", "partial", "unpaid", "overdue"] as const).includes(
    filterParam as InvoiceListFilter,
  )
    ? (filterParam as InvoiceListFilter)
    : "all";

  const all = await listInvoiceBalancesWithClient("all");
  const rows = filter === "all" ? all : all.filter((r) => r.status === filter);

  const collected = all.reduce((sum, r) => sum + r.paidPaisa, 0);
  const pending = all.reduce((sum, r) => sum + r.balancePaisa, 0);
  const partialCount = all.filter((r) => r.status === "partial").length;

  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const monthLabel = now.toLocaleDateString("en-US", { month: "long", year: "numeric" });

  const hrefFor = (value: string) => (value === "all" ? "/app/billing" : `/app/billing?filter=${value}`);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-ink">Billing &amp; invoices</h1>
          <p className="text-sm mt-1 text-sub">Monthly invoices and collection status</p>
        </div>
        <GenerateInvoicesButton year={year} month={month} monthLabel={monthLabel} />
      </div>

      <FilterChips options={FILTERS} active={filter} hrefFor={hrefFor} />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-5">
          <p className="text-xs font-semibold uppercase text-sub tracking-wide">Collected</p>
          <p className="text-2xl font-bold mt-1 font-display tabular-nums text-green">{formatPKR(collected)}</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs font-semibold uppercase text-sub tracking-wide">Still pending</p>
          <p className="text-2xl font-bold mt-1 font-display tabular-nums text-amber">{formatPKR(pending)}</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs font-semibold uppercase text-sub tracking-wide">Partial payments</p>
          <p className="text-2xl font-bold mt-1 font-display tabular-nums text-blue">
            {partialCount} invoice{partialCount === 1 ? "" : "s"}
          </p>
        </Card>
      </div>

      <BillingTable rows={rows} />
    </div>
  );
}
