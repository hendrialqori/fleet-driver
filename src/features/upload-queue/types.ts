import type { PhotoField } from "@/shared/types/api"
import type { PhotoSource } from "@/shared/types/photo"

export type QueueStatus = "pending" | "uploading" | "failed" | "expired"

interface QueueItemBase {
  id: string
  driverId: number
  dayKey: string // 'YYYY-MM-DD' WIB saat dibuat
  plateNumber: string | null // kendaraan terpilih saat dibuat
  status: QueueStatus
  attempts: number
  lastError: string | null
  nextAttemptAt: number | null // epoch ms
  createdAt: number // epoch ms
  /** Tambahan: kapan terakhir dicoba (untuk "Terakhir dicoba HH.mm"). */
  lastAttemptAt: number | null
  /** Tambahan: sudah dikompres ulang karena 413 (hanya sekali). */
  shrunk: boolean
}

export interface PhotoQueueItem extends QueueItemBase {
  kind: "photo" // satu-satunya jenis item
  field: PhotoField
  blob: Blob // hasil kompres
  source: PhotoSource
  takenAt: string // ISO +07:00
}

export type QueueItem = PhotoQueueItem
