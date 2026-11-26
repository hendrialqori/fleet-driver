import { useCallback, useMemo, useSyncExternalStore } from "react"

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

  const drafts = useMemo(() => {
    const map: Partial<Record<PhotoField, DraftRecord>> = {}
    for (const d of all) {
      if (d.driverId === driverId && d.dayKey === dayKey) map[d.field] = d
    }
    return map
  }, [all, driverId, dayKey])

  const count = Object.keys(drafts).length

  const setDraft = useCallback(
    (field: PhotoField, data: NewDraft) =>
      putDraft({ driverId, dayKey: todayKeyWIB(), field, ...data }),
    [driverId]
  )

  const discardDraft = useCallback(
    (field: PhotoField) => removeDraft(driverId, todayKeyWIB(), field),
    [driverId]
  )

  /**
   * Simpan Perubahan: semua draf masuk antrean upload sekaligus, lalu draf
   * dihapus dan antrean diproses (online maupun offline). Mengembalikan
   * jumlah foto yang masuk antrean.
   */
  const commitAll = useCallback(
    async ({ plate }: CommitOptions): Promise<number> => {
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
    },
    [drafts]
  )

  return { drafts, count, setDraft, discardDraft, commitAll }
}
