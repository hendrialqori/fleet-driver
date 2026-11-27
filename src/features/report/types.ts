import type { PhotoField } from "@/shared/types/api"

export type { PhotoSource } from "@/shared/types/photo"

export type SlotStatus =
  | "locked"
  | "empty"
  | "processing"
  | "draft"
  | "queued"
  | "uploading"
  | "failed"
  | "sent"

export type QueueWaiting = "signal" | "turn" | "retry"

export interface SlotState {
  field: PhotoField
  status: SlotStatus
  /** URL foto server atau object URL pratinjau lokal. */
  previewUrl: string | null
  /** 0–100 saat `uploading`. */
  progress?: number
  /**
   * Alasan `queued`: offline (`signal`), menunggu giliran dikirim satu per
   * satu (`turn`), atau jeda sebelum dicoba lagi setelah gagal (`retry`).
   */
  waiting?: QueueWaiting
  /** Pesan error saat `failed`. */
  error?: string
  /** Hanya Nota BBM: `fuel_receipt_uploaded_at` (ISO). */
  sentAt?: string | null
  /** Id item antrean (untuk "Ulangi"). */
  queueItemId?: string
}
