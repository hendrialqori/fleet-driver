import { useSyncExternalStore } from "react"

import { useAuth } from "@/features/auth"
import { enqueuePhoto, flushQueue } from "@/features/upload-queue"
import type { PhotoField } from "@/shared/types/api"
import type { PhotoSource } from "@/shared/types/photo"
import { PHOTO_FIELD_ORDER } from "@/shared/types/photo"
import { todayKeyWIB } from "@/shared/utils/datetime"

import {
  getDraftsSnapshot,
  putDraft,
  removeDraft,
  subscribeDrafts,
  type DraftRecord,
} from "../services/draftStore"

export interface NewDraft {
  blob: Blob
  source: PhotoSource
  takenAt: string
}

export interface CommitOptions {
  /** Kendaraan saat Simpan; dikirim antrean hanya bila log hari ini masih `null`. */
  plate: string | null
}

export function useDrafts() {
  const driverId = useAuth()?.driver.id ?? 0
  const all = useSyncExternalStore(
    subscribeDrafts,
    getDraftsSnapshot,
    getDraftsSnapshot
  )
  const dayKey = todayKeyWIB()

  const drafts: Partial<Record<PhotoField, DraftRecord>> = {}
  for (const d of all) {
    if (d.driverId === driverId && d.dayKey === dayKey) drafts[d.field] = d
  }

  const count = Object.keys(drafts).length

  const setDraft = (field: PhotoField, data: NewDraft) =>
    putDraft({ driverId, dayKey: todayKeyWIB(), field, ...data })

  const discardDraft = (field: PhotoField) =>
    removeDraft(driverId, todayKeyWIB(), field)

  /**
   * Simpan Perubahan: semua draf masuk antrean upload sekaligus, lalu draf
   * dihapus dan antrean diproses (online maupun offline). Mengembalikan
   * jumlah foto yang masuk antrean.
   */
  async function commitAll({ plate }: CommitOptions): Promise<number> {
    let count = 0
    for (const field of PHOTO_FIELD_ORDER) {
      const draft = drafts[field]
      if (!draft) continue
      await enqueuePhoto({
        driverId: draft.driverId,
        dayKey: draft.dayKey,
        plateNumber: plate,
        field,
        blob: draft.blob,
        source: draft.source,
        takenAt: draft.takenAt,
      })
      await removeDraft(draft.driverId, draft.dayKey, field)
      count++
    }
    if (count > 0) void flushQueue()
    return count
  }

  return { drafts, count, setDraft, discardDraft, commitAll }
}
