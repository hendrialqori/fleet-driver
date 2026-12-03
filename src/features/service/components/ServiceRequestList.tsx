import { Loader2Icon, WrenchIcon } from "lucide-react"

import { Button } from "@/components/ui/button"

import { useServiceRequests } from "../hooks/useServiceRequests"
import type { ServiceListScope } from "../types"
import { errorMessage } from "../utils"
import { ServiceRequestCard } from "./ServiceRequestCard"
import { ServiceRequestCardSkeleton } from "./ServiceRequestCardSkeleton"

/** Satu daftar pengajuan (scope) dengan "Muat lagi". */
export function ServiceRequestList({ scope }: { scope: ServiceListScope }) {
  const query = useServiceRequests(scope)
  const requests = query.data?.pages.flatMap((p) => p.data) ?? []
  const title = scope === "approval" ? "Menunggu approve" : "Pengajuan saya"

  return (
    <section
      aria-labelledby="service-list-title"
      className="flex flex-col pb-4"
    >
      <h2
        id="service-list-title"
        className="px-1 pb-3 text-sm font-semibold tracking-wider text-zinc-600 uppercase"
      >
        {title}
      </h2>

      {query.isPending ? (
        <ul
          className="flex flex-col gap-3"
          aria-busy
          aria-label="Memuat daftar pengajuan"
        >
          {[0, 1, 2].map((i) => (
            <li key={i}>
              <ServiceRequestCardSkeleton showDriver={scope === "approval"} />
            </li>
          ))}
        </ul>
      ) : query.isError && requests.length === 0 ? (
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
      ) : requests.length === 0 ? (
        <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
          <span className="flex size-14 items-center justify-center rounded-full bg-red-50 text-primary">
            <WrenchIcon className="size-7" aria-hidden />
          </span>
          <p className="text-base text-zinc-700">
            {scope === "approval"
              ? "Tidak ada pengajuan yang menunggu approve."
              : "Belum ada pengajuan service."}
          </p>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {requests.map((request) => (
            <li key={request.id}>
              <ServiceRequestCard
                request={request}
                showDriver={scope === "approval"}
              />
            </li>
          ))}
        </ul>
      )}

      {query.hasNextPage && (
        <Button
          variant="outline"
          className="mt-3 h-11 rounded-xl text-base"
          disabled={query.isFetchingNextPage}
          onClick={() => void query.fetchNextPage()}
        >
          {query.isFetchingNextPage && (
            <Loader2Icon className="size-5 animate-spin" aria-hidden />
          )}
          Muat lagi
        </Button>
      )}
    </section>
  )
}
