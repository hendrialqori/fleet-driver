import { ChevronRightIcon } from "lucide-react"
import { memo } from "react"
import { Link } from "react-router"

import type { ServiceRequest } from "@/shared/types/api"

import { formatServiceDate } from "../utils"
import { ServiceCardFooter } from "./ServiceCardFooter"
import { ServiceStatusPill } from "./ServiceStatusPill"
import { ServiceTypeChips } from "./ServiceTypeChips"

/**
 * Kartu di daftar pengajuan; seluruh kartu membuka detail. `memo`: refetch
 * daftar (cache TanStack mempertahankan objek yang tidak berubah) hanya
 * me-render kartu yang berubah.
 */
export const ServiceRequestCard = memo(function ServiceRequestCard({
  request,
  showDriver = false,
}: {
  request: ServiceRequest
  /** Daftar "Perlu approve": tampilkan nama pengaju. */
  showDriver?: boolean
}) {
  const meta = [
    showDriver ? request.driver?.fullname : null,
    formatServiceDate(request),
    request.workshop_name,
  ]
    .filter(Boolean)
    .join(" · ")

  return (
    <Link
      to={`/service/${request.id}`}
      className="block overflow-hidden rounded-2xl border border-zinc-200 bg-white active:bg-zinc-50"
    >
      <div className="flex flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xl leading-tight font-bold text-zinc-900">
              {request.plate_number}
            </p>
            <p className="text-sm text-zinc-600">{meta}</p>
          </div>
          <ServiceStatusPill status={request.status} />
        </div>
        <ServiceTypeChips types={request.service_types} />
        <p className="line-clamp-2 text-base text-zinc-800">
          {request.complaint}
        </p>
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-zinc-200 px-4 py-3 text-sm">
        <ServiceCardFooter request={request} />
        <ChevronRightIcon
          className="size-5 shrink-0 text-zinc-500"
          aria-hidden
        />
      </div>
    </Link>
  )
})
