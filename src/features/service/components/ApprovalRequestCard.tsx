import { ChevronRightIcon, ImageIcon, MapPinIcon } from "lucide-react"
import { memo } from "react"
import { Link } from "react-router"

import type { ServiceRequest } from "@/shared/types/api"

import { formatServiceDate, formatSubmittedAt } from "../utils"
import { RequesterAvatar } from "./RequesterAvatar"
import { ServiceTypeChips } from "./ServiceTypeChips"

/**
 * Kartu "Perlu approve": pengaju, plat · tanggal service, waktu diajukan,
 * jenis, keluhan, jumlah foto, bengkel → detail. `memo`: refetch daftar hanya
 * me-render kartu yang berubah.
 */
export const ApprovalRequestCard = memo(function ApprovalRequestCard({
  request,
}: {
  request: ServiceRequest
}) {
  const name = request.driver?.fullname ?? "Driver tidak diketahui"
  const photos = request.photo_counts.documentation

  return (
    <Link
      to={`/service/${request.id}`}
      className="block overflow-hidden rounded-2xl border border-zinc-200 bg-white active:bg-zinc-50"
    >
      <div className="flex flex-col gap-3 p-4">
        <div className="flex items-start gap-3">
          <RequesterAvatar name={request.driver?.fullname} />
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-3">
              <p className="truncate text-lg leading-tight font-bold text-zinc-900">
                {name}
              </p>
              <time
                dateTime={request.created_at}
                className="shrink-0 text-sm text-zinc-600"
              >
                {formatSubmittedAt(request.created_at)}
              </time>
            </div>
            <p className="pt-0.5 text-sm text-zinc-600">
              {request.plate_number} · {formatServiceDate(request)}
            </p>
          </div>
        </div>
        <ServiceTypeChips types={request.service_types} />
        <p className="line-clamp-2 text-base text-zinc-800">
          {request.complaint}
        </p>
        {(photos > 0 || request.workshop_name) && (
          <p className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-zinc-600">
            {photos > 0 && (
              <span className="flex items-center gap-1.5">
                <ImageIcon className="size-4 shrink-0" aria-hidden />
                {photos} foto
              </span>
            )}
            {request.workshop_name && (
              <span className="flex min-w-0 items-center gap-1.5">
                <MapPinIcon className="size-4 shrink-0" aria-hidden />
                <span className="truncate">{request.workshop_name}</span>
              </span>
            )}
          </p>
        )}
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-zinc-200 px-4 py-3 text-base font-semibold text-primary">
        Lihat & approve
        <ChevronRightIcon className="size-5 shrink-0" aria-hidden />
      </div>
    </Link>
  )
})
