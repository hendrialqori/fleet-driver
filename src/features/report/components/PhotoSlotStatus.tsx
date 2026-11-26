import { ClockIcon } from "lucide-react"

import { formatTime } from "@/shared/utils/datetime"

import type { SlotState } from "../types"

/** Baris status di bawah label kotak foto. */
export function PhotoSlotStatus({ state }: { state: SlotState }) {
  switch (state.status) {
    case "draft":
      return (
        <p className="text-sm leading-snug text-amber-300">
          Belum disimpan · ketuk untuk ganti
        </p>
      )
    case "queued":
      return (
        <p className="flex items-center gap-1 text-sm text-amber-300">
          <ClockIcon className="size-4" aria-hidden />
          Menunggu sinyal
        </p>
      )
    case "uploading": {
      const pct = Math.round(state.progress ?? 0)
      return (
        <div className="pt-1">
          <div className="h-1.5 overflow-hidden rounded-full bg-white/20">
            <div
              className="h-full rounded-full bg-white transition-[width]"
              style={{ width: `${pct}%` }}
            />
          </div>
          <p className="pt-1 text-sm text-white/80">Mengirim… {pct}%</p>
        </div>
      )
    }
    case "failed":
      return (
        <p className="line-clamp-2 text-sm leading-snug text-red-300">
          {state.error ?? "Gagal dikirim"}
        </p>
      )
    case "sent":
      return (
        <p className="text-sm text-white/80">
          {state.sentAt ? `Terkirim · ${formatTime(state.sentAt)}` : "Terkirim"}
        </p>
      )
    default:
      return null
  }
}
