import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";

export default function DashboardLoading() {
  return (
    <div className="flex flex-col gap-6">
      <div className="rounded-2xl p-6 md:p-8 bg-teal-tint">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-7 w-3/4 mt-3" />
        <Skeleton className="h-9 w-48 mt-4 rounded-lg" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i} className="p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="w-8 h-8 rounded-lg" />
            </div>
            <div>
              <Skeleton className="h-7 w-16" />
              <Skeleton className="h-3 w-24 mt-2" />
            </div>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <Card className="p-6 lg:col-span-3">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-3 w-48 mt-2" />
          <Skeleton className="h-48 w-full mt-4" />
        </Card>
        <Card className="p-6 lg:col-span-2">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-3 w-40 mt-2" />
          <div className="flex flex-col gap-3 mt-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
