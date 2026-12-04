import { useSyncExternalStore } from "react"

import { useAuth } from "@/features/auth"
import { todayKeyWIB } from "@/shared/utils/datetime"

import { retryAll, retryItem } from "../services/queueProcessor"
import { getQueueSnapshot, remove, subscribe } from "../services/queueStore"
import type { QueueItem, QueueStatus } from "../types"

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

  const items: readonly QueueItem[] = all.filter((i) => i.driverId === driverId)
  const countOf = (...statuses: QueueStatus[]) =>
    items.filter((i) => statuses.includes(i.status)).length
  const attempts = items.map((i) => i.lastAttemptAt ?? 0)

  return {
    items,
    pendingCount: countOf("pending", "uploading"),
    failedCount: countOf("failed"),
    expiredCount: countOf("expired"),
    todayCount: items.filter(
      (i) => i.dayKey === today && i.status !== "expired"
    ).length,
    lastAttemptAt: Math.max(0, ...attempts) || null,
    retry: retryItem,
    retryAll,
    remove,
  }
}
