import { ChevronRightIcon } from "lucide-react"
import { memo } from "react"
import { Link } from "react-router"

import type { ServiceRequest } from "@/shared/types/api"
import {
  dayKeyToDate,
  formatDayMonth,
  formatDayMonthYear,
} from "@/shared/utils/datetime"

import { formatDayMonthTime } from "../utils"
import { RequesterAvatar } from "./RequesterAvatar"
import { ServiceStatusPill } from "./ServiceStatusPill"
import { ServiceTypeChips } from "./ServiceTypeChips"

/** "Approved · 24 Nov, 09.12 · selesai 19 Nov" / "Ditolak · 30 Nov, 10.00" */
function decisionText(request: ServiceRequest): string {
  if (request.status === "rejected") {
    return request.rejected_at
      ? `Ditolak · ${formatDayMonthTime(request.rejected_at)}`
      : "Ditolak"
  }
  return [
    request.approved_at
      ? `Approved · ${formatDayMonthTime(request.approved_at)}`
      : "Approved",
    request.completed_at
      ? `selesai ${formatDayMonth(request.completed_at)}`
      : null,
  ]
    .filter(Boolean)
    .join(" · ")
}

/** Kartu "Riwayat" approval: pengaju, status, dan waktu keputusan. */
export const ApprovalHistoryCard = memo(function ApprovalHistoryCard({
  request,
}: {
  request: ServiceRequest
}) {
  return (
    <Link
      to={`/service/${request.id}`}
      className="block overflow-hidden rounded-2xl border border-zinc-200 bg-white active:bg-zinc-50"
    >
      <div className="flex flex-col gap-3 p-4">
        <div className="flex items-start gap-3">
          <RequesterAvatar name={request.driver?.fullname} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-lg leading-tight font-bold text-zinc-900">
              {request.driver?.fullname ?? "Driver tidak diketahui"}
            </p>
            <p className="pt-0.5 text-sm text-zinc-600">
              {request.plate_number} ·{" "}
              {formatDayMonthYear(dayKeyToDate(request.service_date))}
            </p>
          </div>
          <ServiceStatusPill status={request.status} />
        </div>
        <ServiceTypeChips types={request.service_types} />
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-zinc-200 px-4 py-3 text-sm">
        <span className="min-w-0 truncate text-muted-foreground">
          {decisionText(request)}
        </span>
        <ChevronRightIcon
          className="size-5 shrink-0 text-zinc-500"
          aria-hidden
        />
      </div>
    </Link>
  )
})
