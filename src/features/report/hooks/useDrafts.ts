import { useCallback, useMemo, useSyncExternalStore } from "react"

import { useAuth } from "@/features/auth"
import { postPhoto } from "@/features/upload-queue"
import { queryClient } from "@/shared/lib/queryClient"
import { queryKeys } from "@/shared/lib/queryKeys"
import type { PhotoField, TodayLogResponse } from "@/shared/types/api"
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
  /** Kendaraan terpilih; hanya dikirim bila log hari ini masih `null`. */
  plate: string | null
  onProgress?: (field: PhotoField, percent: number) => void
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
   * SEMENTARA (Fase 4): kirim setiap draf langsung, satu request per foto,
   * berurutan. Fase 5 menggantinya dengan `enqueue()`.
   */
  const commitAll = useCallback(
    async ({ plate, onProgress }: CommitOptions): Promise<number> => {
      const key = queryKeys.todayLog(driverId)
      let sent = 0
      for (const field of PHOTO_FIELD_ORDER) {
        const draft = drafts[field]
        if (!draft) continue
        const current = queryClient.getQueryData<TodayLogResponse>(key)
        const res = await postPhoto(
          {
            field,
            blob: draft.blob,
            takenAt: draft.takenAt,
            plateNumber: current?.log ? undefined : plate,
          },
          (pct) => onProgress?.(field, pct)
        )
        queryClient.setQueryData(key, res)
        await removeDraft(draft.driverId, draft.dayKey, field)
        sent++
      }
      return sent
    },
    [driverId, drafts]
  )

  return { drafts, count, setDraft, discardDraft, commitAll }
}
