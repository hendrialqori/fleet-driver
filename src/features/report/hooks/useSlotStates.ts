import { useMemo } from "react"

import type { PhotoField, TodayLog } from "@/shared/types/api"
import { PHOTO_FIELD_ORDER } from "@/shared/types/photo"

import type { SlotState } from "../types"

/** Ringkasan item antrean untuk satu kotak. */
export interface QueueSlotInfo {
  id: string
  status: "queued" | "uploading" | "failed"
  previewUrl: string | null
  progress?: number
  error?: string
}

interface SlotStateInput {
  log: TodayLog | null | undefined
  /** Belum pilih kendaraan & log belum ada → semua kotak terkunci. */
  locked: boolean
  /** Field yang punya draf + URL pratinjaunya (bisa belum siap). */
  drafts: Partial<Record<PhotoField, string | null>>
  queue: Partial<Record<PhotoField, QueueSlotInfo>>
}

/** Status tiap kotak foto; prioritas: draf > antrean > server (SPEC C.5). */
export function useSlotStates({
  log,
  locked,
  drafts,
  queue,
}: SlotStateInput): SlotState[] {
  return useMemo(
    () =>
      PHOTO_FIELD_ORDER.map((field): SlotState => {
        if (locked) return { field, status: "locked", previewUrl: null }

        if (field in drafts) {
          return { field, status: "draft", previewUrl: drafts[field] ?? null }
        }

        const item = queue[field]
        if (item) {
          return {
            field,
            status: item.status,
            previewUrl: item.previewUrl,
            progress: item.progress,
            error: item.error,
            queueItemId: item.id,
          }
        }

        const url = log?.photos[field] ?? null
        if (url) {
          return {
            field,
            status: "sent",
            previewUrl: url,
            sentAt:
              field === "fuel_receipt" ? log?.fuel_receipt_uploaded_at : null,
          }
        }
        return { field, status: "empty", previewUrl: null }
      }),
    [log, locked, drafts, queue]
  )
}
