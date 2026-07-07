import { listClientsPaginated } from "@/data/clients";
import { listInvoiceBalances, type InvoiceWithBalance } from "@/data/invoices";
import { listPackages } from "@/data/packages";
import { listRouters } from "@/data/routers";
import { FilterChips } from "@/components/ui/FilterChips";
import { SearchBox } from "./SearchBox";
import { ClientsTable } from "./ClientsTable";
import type { ClientListFilter } from "@/data/clients";

const PAGE_SIZE = 25;

const FILTERS: { label: string; value: ClientListFilter }[] = [
  { label: "All", value: "all" },
  { label: "Active", value: "active" },
  { label: "Overdue", value: "overdue" },
  { label: "Suspended", value: "suspended" },
];

export default async function ClientsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : undefined;
  const filterParam = typeof sp.filter === "string" ? sp.filter : "all";
  const filter: ClientListFilter = (["all", "active", "suspended", "overdue"] as const).includes(
    filterParam as ClientListFilter,
  )
    ? (filterParam as ClientListFilter)
    : "all";
  const page = Math.max(1, Number(sp.page) || 1);

  const [{ clients, total }, allBalances, packages, routers] = await Promise.all([
    listClientsPaginated({ search: q, filter, page, pageSize: PAGE_SIZE }),
    listInvoiceBalances(),
    listPackages(),
    listRouters(),
  ]);

  const latestByClient = new Map<string, InvoiceWithBalance>();
  for (const inv of allBalances) {
    const existing = latestByClient.get(inv.clientId);
    if (!existing || inv.dueDate > existing.dueDate) latestByClient.set(inv.clientId, inv);
  }
  const billingByClient: Record<string, InvoiceWithBalance> = Object.fromEntries(latestByClient);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const hrefFor = (value: string) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (value !== "all") params.set("filter", value);
    const qs = params.toString();
    return qs ? `/app/clients?${qs}` : "/app/clients";
  };

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="font-display text-2xl md:text-3xl font-bold text-ink">Clients</h1>
        <p className="text-sm mt-1 text-sub">Search, filter and manage your subscriber base</p>
      </div>

      <div className="flex flex-col lg:flex-row lg:items-center gap-3 justify-between">
        <SearchBox />
        <FilterChips options={FILTERS} active={filter} hrefFor={hrefFor} />
      </div>

      <ClientsTable
        clients={clients}
        billingByClient={billingByClient}
        packages={packages}
        routers={routers}
        searchTerm={q ?? ""}
      />

      <div className="flex items-center justify-between text-xs text-sub">
        <p>
          Showing {clients.length} of {total} client{total === 1 ? "" : "s"}
        </p>
        {totalPages > 1 && (
          <div className="flex gap-2">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => {
              const params = new URLSearchParams();
              if (q) params.set("q", q);
              if (filter !== "all") params.set("filter", filter);
              if (p > 1) params.set("page", String(p));
              const qs = params.toString();
              const href = qs ? `/app/clients?${qs}` : "/app/clients";
              return (
                <a
                  key={p}
                  href={href}
                  className={`w-7 h-7 flex items-center justify-center rounded-lg ${
                    p === page ? "bg-teal text-white" : "bg-white border border-line text-sub"
                  }`}
                >
                  {p}
                </a>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
