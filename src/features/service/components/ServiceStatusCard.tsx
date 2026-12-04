import { cn } from "cn"
import { CheckIcon, ClockIcon, XIcon, type LucideIcon } from "lucide-react"

import type { DeciderRole, ServiceRequest } from "@/shared/types/api"
import { formatShortDate, formatTime } from "@/shared/utils/datetime"

import { isSupervisorRequest, ROLE_LABEL } from "../utils"

/** "Supervisor · Senin, 24 Nov 2026 · 09.12" */
function decisionLine(role: DeciderRole | null, at: string | null) {
  if (!at) return null
  return [role ? ROLE_LABEL[role] : null, formatShortDate(at), formatTime(at)]
    .filter(Boolean)
    .join(" · ")
}

interface StatusView {
  icon: LucideIcon
  tone: string
  title: string
  titleClass: string
  sub: string | null
}

function statusView(request: ServiceRequest): StatusView {
  switch (request.status) {
    case "pending":
      return {
        icon: ClockIcon,
        tone: "bg-amber-100 text-amber-800",
        title: "Belum di-approve",
        titleClass: "text-amber-900",
        // Pengajuan supervisor driver hanya diputuskan admin.
        sub: isSupervisorRequest(request)
          ? "Menunggu persetujuan admin"
          : "Menunggu persetujuan supervisor",
      }
    case "rejected":
      return {
        icon: XIcon,
        tone: "bg-red-100 text-red-700",
        title: `Ditolak oleh ${request.rejector_name ?? "-"}`,
        titleClass: "text-red-800",
        sub: decisionLine(request.rejector_role, request.rejected_at),
      }
    default: {
      // approved / completed: siapa yang menyetujui.
      const approval = decisionLine(request.approver_role, request.approved_at)
      return {
        icon: CheckIcon,
        tone: "bg-green-100 text-green-700",
        title: `Disetujui oleh ${request.approver_name ?? "-"}`,
        titleClass: "text-green-800",
        sub:
          request.status === "completed" && request.completed_at
            ? [approval, `Selesai ${formatShortDate(request.completed_at)}`]
                .filter(Boolean)
                .join("\n")
            : approval,
      }
    }
  }
}

/** Kartu status di atas detail pengajuan (+ alasan bila ditolak). */
export function ServiceStatusCard({ request }: { request: ServiceRequest }) {
  const view = statusView(request)
  const Icon = view.icon
  const rejected = request.status === "rejected"

  return (
    <section
      className={cn(
        "rounded-2xl border bg-white p-4",
        rejected ? "border-red-200" : "border-zinc-200"
      )}
    >
      <div className="flex items-center gap-4">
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
          {view.sub && (
            <p className="text-sm whitespace-pre-line text-zinc-600">
              {view.sub}
            </p>
          )}
        </div>
      </div>
      {rejected && request.rejection_reason && (
        <div className="mt-4 rounded-xl bg-red-50 p-3 ring-1 ring-red-100 ring-inset">
          <p className="text-sm font-semibold text-red-800">Alasan penolakan</p>
          <p className="pt-0.5 text-base whitespace-pre-line text-red-950">
            {request.rejection_reason}
          </p>
        </div>
      )}
    </section>
  )
}
