import type { QueueItem } from "@/features/upload-queue"
import type { PhotoField, TodayLog } from "@/shared/types/api"

import type { SlotState } from "./types"

export type QueueByField = Partial<Record<PhotoField, QueueItem>>

/** Item antrean hari ini per field (yang terbaru menang; kedaluwarsa diabaikan). */
export function latestQueueItems(
  items: readonly QueueItem[],
  today: string
): QueueByField {
  const map: QueueByField = {}
  for (const item of items) {
    if (item.dayKey !== today || item.status === "expired") continue
    const prev = map[item.field]
    if (!prev || prev.createdAt < item.createdAt) map[item.field] = item
  }
  return map
}

interface SlotInput {
  log: TodayLog | null
  /** Belum pilih kendaraan & log belum ada → semua kotak terkunci. */
  locked: boolean
  /** Field yang fotonya sedang dikompres. */
  processing: ReadonlySet<PhotoField>
  hasDraft: (field: PhotoField) => boolean
  queued: QueueByField
  /** Object URL foto lokal per field (draf, atau antrean bila tidak ada draf). */
  localUrls: Partial<Record<PhotoField, string>>
  online: boolean
}

/** Status satu kotak foto; prioritas: draf > antrean > server (SPEC C.5). */
export function buildSlot(field: PhotoField, input: SlotInput): SlotState {
  const { log, queued, localUrls } = input
  if (input.locked) return { field, status: "locked", previewUrl: null }
  if (input.processing.has(field)) {
    return { field, status: "processing", previewUrl: null }
  }
  const previewUrl = localUrls[field] ?? null
  if (input.hasDraft(field)) return { field, status: "draft", previewUrl }

  const item = queued[field]
  if (item) {
    return {
      field,
      status:
        item.status === "uploading" || item.status === "failed"
          ? item.status
          : "queued",
      previewUrl,
      error: item.lastError ?? undefined,
      waiting: !input.online
        ? "signal"
        : item.attempts > 0 && item.lastError
          ? "retry"
          : "turn",
      queueItemId: item.id,
    }
  }

  const url = log?.photos[field] ?? null
  if (url) {
    return {
      field,
      status: "sent",
      previewUrl: url,
      sentAt: field === "fuel_receipt" ? log?.fuel_receipt_uploaded_at : null,
    }
  }
  return { field, status: "empty", previewUrl: null }
}
