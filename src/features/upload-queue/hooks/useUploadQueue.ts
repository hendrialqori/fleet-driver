import { useCallback, useMemo, useSyncExternalStore } from "react"

import { useAuth } from "@/features/auth"
import { todayKeyWIB } from "@/shared/utils/datetime"

import { retryAll, retryItem } from "../services/queueProcessor"
import { getQueueSnapshot, remove, subscribe } from "../services/queueStore"
import type { QueueItem } from "../types"

/**
 * Isi antrean driver + ringkasan. Progres upload sengaja tidak di sini (naik
 * tiap 1%): pakai `useUploadProgress(id)` di komponen yang menampilkannya.
 */
export function useUploadQueue() {
  const driverId = useAuth()?.driver.id ?? 0
  const all = useSyncExternalStore(
    subscribe,
    getQueueSnapshot,
    getQueueSnapshot
  )
  const today = todayKeyWIB()

  const items = useMemo(
    () => all.filter((i) => i.driverId === driverId),
    [all, driverId]
  )

  const stats = useMemo(() => {
    let pendingCount = 0
    let failedCount = 0
    let expiredCount = 0
    let todayCount = 0
    let lastAttemptAt: number | null = null
    for (const i of items) {
      if (i.status === "pending" || i.status === "uploading") pendingCount++
      if (i.status === "failed") failedCount++
      if (i.status === "expired") expiredCount++
      if (i.dayKey === today && i.status !== "expired") todayCount++
      if (
        i.lastAttemptAt &&
        (!lastAttemptAt || i.lastAttemptAt > lastAttemptAt)
      )
        lastAttemptAt = i.lastAttemptAt
    }
    return {
      pendingCount,
      failedCount,
      expiredCount,
      todayCount,
      lastAttemptAt,
    }
  }, [items, today])

  const retry = useCallback((id: string) => retryItem(id), [])
  const removeItem = useCallback((id: string) => remove(id), [])

  return {
    items: items as readonly QueueItem[],
    ...stats,
    retry,
    retryAll,
    remove: removeItem,
  }
}
