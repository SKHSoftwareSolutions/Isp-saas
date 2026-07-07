import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";

export default function BillingLoading() {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <div>
          <Skeleton className="h-7 w-32" />
          <Skeleton className="h-3 w-56 mt-2" />
        </div>
        <Skeleton className="h-10 w-44 rounded-xl" />
      </div>

      <div className="flex flex-wrap gap-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-8 w-20 rounded-lg" />
        ))}
      </div>

      <Card className="overflow-hidden">
        <div className="px-5 py-3 bg-[#FAFCFB] border-b border-line">
          <Skeleton className="h-3 w-full max-w-md" />
        </div>
        <div className="divide-y divide-line">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="px-5 py-4 flex items-center gap-4">
              <div className="flex-1">
                <Skeleton className="h-3.5 w-40" />
                <Skeleton className="h-3 w-24 mt-2" />
              </div>
              <Skeleton className="h-3.5 w-20 tabular-nums" />
              <Skeleton className="h-5 w-16 rounded-full" />
              <Skeleton className="h-7 w-7 rounded-lg" />
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
