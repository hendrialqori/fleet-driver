import { cn } from "cn"

import type { ServiceRequestStatus } from "@/shared/types/api"

import { STATUS_LABEL } from "../utils"

const STYLE: Record<ServiceRequestStatus, string> = {
  pending: "bg-amber-100 text-amber-900",
  approved: "bg-green-100 text-green-800",
  completed: "bg-zinc-100 text-zinc-700",
  rejected: "bg-red-100 text-red-800",
}

export function ServiceStatusPill({
  status,
}: {
  status: ServiceRequestStatus
}) {
  return (
    <span
      className={cn(
        "inline-flex h-7 shrink-0 items-center rounded-full px-3 text-sm font-semibold whitespace-nowrap",
        STYLE[status]
      )}
    >
      {STATUS_LABEL[status]}
    </span>
  )
}
