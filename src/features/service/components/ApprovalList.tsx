import { ClipboardCheckIcon, Loader2Icon } from "lucide-react"

import { Button } from "@/components/ui/button"

import { useLoadMoreOnScroll } from "../hooks/useLoadMoreOnScroll"
import { useServiceRequests } from "../hooks/useServiceRequests"
import { errorMessage, groupByDecisionMonth } from "../utils"
import { ApprovalHistoryCard } from "./ApprovalHistoryCard"
import { ApprovalRequestCard } from "./ApprovalRequestCard"
import { ServiceRequestCardSkeleton } from "./ServiceRequestCardSkeleton"

const HEADING_CLASS =
  "px-1 pb-3 text-sm font-semibold tracking-wider text-zinc-600 uppercase"

/**
 * Daftar Approval: "Perlu approve" (`scope=approval`, terlama dulu) atau
 * "Riwayat" (`scope=approval-history`, per bulan keputusan). Halaman
 * berikutnya dimuat saat di-scroll (20 per halaman).
 */
export function ApprovalList({ history }: { history: boolean }) {
  const query = useServiceRequests(history ? "approval-history" : "approval")
  const requests = query.data?.pages.flatMap((p) => p.data) ?? []
  const total = query.data?.pages[0]?.total ?? 0
  const sentinel = useLoadMoreOnScroll<HTMLDivElement>(
    query.hasNextPage && !query.isFetchingNextPage && !query.isError,
    () => void query.fetchNextPage()
  )

  if (query.isPending) {
    return (
      <ul
        className="flex flex-col gap-3 pb-4"
        aria-busy
        aria-label="Memuat daftar pengajuan"
      >
        {[0, 1, 2].map((i) => (
          <li key={i}>
            <ServiceRequestCardSkeleton />
          </li>
        ))}
      </ul>
    )
  }

  if (query.isError && requests.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-zinc-200 bg-white p-5 text-center">
        <p className="text-base text-zinc-700">
          {errorMessage(query.error, "Daftar pengajuan belum bisa dimuat.")}
        </p>
        <Button
          variant="outline"
          className="h-11 rounded-xl px-4"
          onClick={() => void query.refetch()}
        >
          Coba lagi
        </Button>
      </div>
    )
  }

  if (requests.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
        <span className="flex size-14 items-center justify-center rounded-full bg-red-50 text-primary">
          <ClipboardCheckIcon className="size-7" aria-hidden />
        </span>
        <p className="text-base text-zinc-700">
          {history
            ? "Belum ada riwayat approval"
            : "Tidak ada pengajuan yang menunggu"}
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col pb-4">
      {history ? (
        groupByDecisionMonth(requests).map((group) => (
          <section
            key={group.key}
            aria-labelledby={`month-${group.key}`}
            className="pb-4"
          >
            <h2 id={`month-${group.key}`} className={HEADING_CLASS}>
              {group.label}
            </h2>
            <ul className="flex flex-col gap-3">
              {group.items.map((request) => (
                <li key={request.id}>
                  <ApprovalHistoryCard request={request} />
                </li>
              ))}
            </ul>
          </section>
        ))
      ) : (
        <section aria-labelledby="approval-pending-title">
          <h2 id="approval-pending-title" className={HEADING_CLASS}>
            {total} pengajuan menunggu
          </h2>
          <ul className="flex flex-col gap-3">
            {requests.map((request) => (
              <li key={request.id}>
                <ApprovalRequestCard request={request} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <div ref={sentinel} aria-hidden className="h-px" />
      {query.isFetchingNextPage && (
        <p className="flex items-center justify-center gap-2 py-3 text-sm text-zinc-600">
          <Loader2Icon className="size-4 animate-spin" aria-hidden />
          Memuat…
        </p>
      )}
      {query.isFetchNextPageError && (
        <Button
          variant="outline"
          className="mt-3 h-11 rounded-xl text-base"
          onClick={() => void query.fetchNextPage()}
        >
          Muat lagi
        </Button>
      )}
    </div>
  )
}
