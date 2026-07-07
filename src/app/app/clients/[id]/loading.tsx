import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";

export default function ClientDetailLoading() {
  return (
    <div className="flex flex-col gap-5">
      <Skeleton className="h-4 w-28" />

      <div className="flex items-center gap-4">
        <Skeleton className="h-14 w-14 rounded-full shrink-0" />
        <div className="flex-1">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-3 w-32 mt-2" />
        </div>
        <Skeleton className="h-9 w-24 rounded-xl" />
        <Skeleton className="h-9 w-24 rounded-xl" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="p-6 lg:col-span-2 flex flex-col gap-4">
          <Skeleton className="h-5 w-32" />
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex justify-between">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-3 w-32" />
            </div>
          ))}
        </Card>
        <Card className="p-6 flex flex-col gap-4">
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-24 w-full" />
        </Card>
      </div>
    </div>
  );
}
