import type { PhotoField } from "@/shared/types/api"

export type { PhotoSource } from "@/shared/types/photo"

export type SlotStatus =
  "locked" | "empty" | "draft" | "queued" | "uploading" | "failed" | "sent"

export interface SlotState {
  field: PhotoField
  status: SlotStatus
  /** URL foto server atau object URL pratinjau lokal. */
  previewUrl: string | null
  /** 0–100 saat `uploading`. */
  progress?: number
  /** Pesan error saat `failed`. */
  error?: string
  /** Hanya Nota BBM: `fuel_receipt_uploaded_at` (ISO). */
  sentAt?: string | null
  /** Id item antrean (untuk "Ulangi"). */
  queueItemId?: string
}
