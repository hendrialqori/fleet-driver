import { cn } from "cn"
import { CheckCheckIcon, CheckIcon, ClockIcon } from "lucide-react"

import type { ServiceRequest } from "@/shared/types/api"
import { formatShortDate, formatTime } from "@/shared/utils/datetime"

import { APPROVER_ROLE_LABEL } from "../utils"

/** "Supervisor · Senin, 24 Nov 2026 · 09.12" */
function approvalLine(request: ServiceRequest): string | null {
  if (!request.approved_at) return null
  return [
    request.approver_role ? APPROVER_ROLE_LABEL[request.approver_role] : null,
    formatShortDate(request.approved_at),
    formatTime(request.approved_at),
  ]
    .filter(Boolean)
    .join(" · ")
}

/** Kartu status di atas detail pengajuan. */
export function ServiceStatusCard({ request }: { request: ServiceRequest }) {
  const view =
    request.status === "pending"
      ? {
          icon: ClockIcon,
          tone: "bg-amber-100 text-amber-800",
          title: "Belum di-approve",
          titleClass: "text-amber-900",
          sub: "Menunggu persetujuan supervisor",
        }
      : request.status === "approved"
        ? {
            icon: CheckIcon,
            tone: "bg-green-100 text-green-700",
            title: `Disetujui oleh ${request.approver_name ?? "-"}`,
            titleClass: "text-green-800",
            sub: approvalLine(request),
          }
        : {
            icon: CheckCheckIcon,
            tone: "bg-blue-100 text-blue-700",
            title: "Selesai",
            titleClass: "text-blue-800",
            sub: request.approver_name
              ? `Di-approve oleh ${request.approver_name}`
              : null,
          }
  const Icon = view.icon

  return (
    <section className="flex items-center gap-4 rounded-2xl border border-zinc-200 bg-white p-4">
      <span
        className={cn(
          "flex size-12 shrink-0 items-center justify-center rounded-full",
          view.tone
        )}
      >
        <Icon className="size-6" aria-hidden />
      </span>
      <div className="min-w-0">
        <p className={cn("text-lg leading-snug font-bold", view.titleClass)}>
          {view.title}
        </p>
        {view.sub && <p className="text-sm text-zinc-600">{view.sub}</p>}
      </div>
    </section>
  )
}
