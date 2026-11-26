import { useMemo } from "react"

import type { TodayLog } from "@/shared/types/api"
import { PHOTO_FIELD_ORDER } from "@/shared/types/photo"

import type { SlotState } from "../types"

interface SlotStateInput {
  log: TodayLog | null | undefined
  /** Belum pilih kendaraan & log belum ada → semua kotak terkunci. */
  locked: boolean
}

/** Status tiap kotak foto. Fase 3: hanya dari `log.photos`. */
export function useSlotStates({ log, locked }: SlotStateInput): SlotState[] {
  return useMemo(
    () =>
      PHOTO_FIELD_ORDER.map((field): SlotState => {
        if (locked) return { field, status: "locked", previewUrl: null }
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
    [log, locked]
  )
}
