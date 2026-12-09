import { cn } from "@/lib/utils";

export function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("animate-shimmer rounded-md bg-white/[0.04]", className)}
      aria-hidden="true"
      {...props}
    />
  );
}

export function SeatMapSkeleton() {
  return (
    <div className="space-y-5 p-5" aria-hidden="true">
      <Skeleton className="mx-auto h-10 w-3/4 rounded-full" />
      <div className="space-y-2">
        {Array.from({ length: 8 }).map((_, row) => (
          <div key={row} className="flex justify-center gap-1.5">
            <Skeleton className="mr-2 size-5 rounded-sm" />
            {Array.from({ length: 12 }).map((_, seat) => (
              <Skeleton key={seat} className="size-5 rounded-sm" />
            ))}
            <Skeleton className="ml-2 size-5 rounded-sm" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div className="page-container py-10" aria-hidden="true">
      <Skeleton className="h-4 w-28" />
      <Skeleton className="mt-6 h-12 w-2/3 max-w-xl" />
      <Skeleton className="mt-4 h-4 w-full max-w-lg" />
      <div className="mt-10 grid gap-4 md:grid-cols-2">
        <Skeleton className="h-64 rounded-2xl" />
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    </div>
  );
}
