import { formatTime } from "@/shared/utils/datetime"

import type { SlotState } from "../types"

export function queuedText(waiting: SlotState["waiting"]): string {
  if (waiting === "turn") return "Antre dikirim"
  if (waiting === "retry") return "Dicoba lagi sebentar"
  return "Menunggu sinyal"
}

/** Baris status di bawah label kotak foto. */
export function PhotoSlotStatus({
  state,
  progress,
}: {
  state: SlotState
  /** 0–100 saat `uploading`. */
  progress: number | undefined
}) {
  switch (state.status) {
    case "draft":
      return <p className="text-sm text-amber-300">Belum disimpan</p>
    case "queued":
      return (
        <p className="text-sm text-amber-300">{queuedText(state.waiting)}</p>
      )
    case "uploading": {
      const pct = Math.round(progress ?? 0)
      return (
        <div className="pt-1.5" aria-label={`Mengirim ${pct}%`}>
          <div className="h-1.5 overflow-hidden rounded-full bg-white/20">
            <div
              className="h-full rounded-full bg-white transition-[width]"
              style={{ width: `${pct}%` }}
            />
          </div>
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
      // Hanya Nota BBM yang menampilkan jam (aturan domain 9).
      return state.sentAt ? (
        <p className="text-sm text-white/80">
          Terkirim · {formatTime(state.sentAt)}
        </p>
      ) : null
    default:
      return null
  }
}
