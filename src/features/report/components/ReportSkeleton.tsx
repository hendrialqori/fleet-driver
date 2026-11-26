import { Skeleton } from "@/components/ui/skeleton"

/** Placeholder saat laporan hari ini pertama kali dimuat. */
export function ReportSkeleton() {
  return (
    <>
      <div className="rounded-2xl bg-white p-4 shadow-[0_4px_16px_rgba(0,0,0,0.08)]">
        <div className="flex gap-4">
          <Skeleton className="size-[52px] rounded-xl" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-7 w-40" />
            <Skeleton className="h-4 w-48" />
          </div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-[158px] rounded-2xl" />
        ))}
      </div>
    </>
  )
}
