import { CheckIcon, ClockIcon } from "lucide-react"

import type { ServiceRequest } from "@/shared/types/api"

import { formatDayMonthTime } from "../utils"

/** Baris status di bawah kartu daftar pengajuan. */
export function ServiceCardFooter({ request }: { request: ServiceRequest }) {
  if (request.status === "pending") {
    return (
      <span className="flex items-center gap-2 text-zinc-600">
        <ClockIcon className="size-4 shrink-0" aria-hidden />
        Belum di-approve
      </span>
    )
  }
  if (request.status === "approved") {
    return (
      <span className="flex min-w-0 items-center gap-2 text-green-800">
        <CheckIcon className="size-4 shrink-0" aria-hidden />
        <span className="truncate">
          Disetujui oleh <strong>{request.approver_name ?? "-"}</strong>
          {request.approved_at &&
            ` · ${formatDayMonthTime(request.approved_at)}`}
        </span>
      </span>
    )
  }
  return (
    <span className="flex min-w-0 items-center gap-2 text-zinc-600">
      <CheckIcon className="size-4 shrink-0" aria-hidden />
      <span className="truncate">
        Selesai
        {request.approver_name && ` · di-approve oleh ${request.approver_name}`}
      </span>
    </span>
  )
}
