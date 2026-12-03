import { Skeleton } from "@/components/ui/skeleton"

/** Placeholder seukuran `ServiceRequestCard` saat daftar pertama kali dimuat. */
export function ServiceRequestCardSkeleton({
  showDriver = false,
}: {
  /** Daftar "Perlu approve": baris info lebih panjang (ada nama pengaju). */
  showDriver?: boolean
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white">
      <div className="flex flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-2">
            <Skeleton className="h-6 w-32" />
            <Skeleton className={showDriver ? "h-4 w-56" : "h-4 w-44"} />
          </div>
          <Skeleton className="h-7 w-28 rounded-full" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-7 w-20 rounded-full" />
          <Skeleton className="h-7 w-24 rounded-full" />
        </div>
        <div className="flex flex-col gap-2">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-2/3" />
        </div>
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-zinc-200 px-4 py-3">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="size-5 rounded" />
      </div>
    </div>
  )
}
