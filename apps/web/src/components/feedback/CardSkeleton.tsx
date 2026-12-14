import { Skeleton } from "@/components/ui/skeleton";

export function CardSkeleton({ lines = 3 }: { lines?: number }) {
  return (
    <div className="retinacog-card space-y-4 p-5 sm:p-6" aria-busy="true" aria-label="جاري التحميل">
      <div className="flex items-center justify-between gap-3">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-6 w-20 rounded-full" />
      </div>
      <div className="space-y-2.5">
        {Array.from({ length: lines }).map((_, idx) => (
          <Skeleton
            key={idx}
            className={idx === lines - 1 ? "h-4 w-3/4" : "h-4 w-full"}
          />
        ))}
      </div>
    </div>
  );
}
