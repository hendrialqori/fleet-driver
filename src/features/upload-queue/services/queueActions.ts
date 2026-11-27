import { onLogin } from "@/features/auth"
import {
  QUEUE_SYNCED_MESSAGE,
  requestBackgroundSync,
} from "@/shared/lib/backgroundSync"
import {
  isOnline,
  setConnectivityProbe,
  subscribeNetworkStatus,
} from "@/shared/lib/networkStatus"
import { queryClient } from "@/shared/lib/queryClient"
import type { PhotoField } from "@/shared/types/api"
import type { PhotoSource } from "@/shared/types/photo"
import { randomId } from "@/shared/utils/id"

import { processQueue } from "./queueProcessor"
import { enqueue, reloadQueue, removeOtherDrivers } from "./queueStore"

export interface NewQueuePhoto {
  driverId: number
  dayKey: string
  plateNumber: string | null
  field: PhotoField
  blob: Blob
  source: PhotoSource
  takenAt: string
}

/** Masukkan foto ke antrean (tanpa langsung memproses). */
export async function enqueuePhoto(photo: NewQueuePhoto): Promise<void> {
  await enqueue({
    id: randomId(),
    kind: "photo",
    status: "pending",
    attempts: 0,
    lastError: null,
    nextAttemptAt: null,
    lastAttemptAt: null,
    createdAt: Date.now(),
    shrunk: false,
    ...photo,
  })
}

/**
 * Picu pengiriman setelah satu/lebih item masuk. Background Sync didaftarkan
 * lebih dulu: bila app ditutup / sinyal hilang di tengah upload, service
 * worker tetap mengirim saat koneksi kembali (sync yang sudah selesai saat
 * online tidak berbahaya: lock sama, item yang sudah terkirim tidak ada lagi).
 */
export function flushQueue(): Promise<void> {
  requestBackgroundSync()
  return processQueue()
}

let configured = false
const RECONNECT_DELAY_MS = 1_000

/**
 * Panggil sekali saat start: bersihkan antrean driver lain setelah login, dan
 * segarkan tampilan setelah service worker mengirim antrean di latar.
 */
export function setupUploadQueue() {
  if (configured) return
  configured = true
  onLogin((res) => {
    void removeOtherDrivers(res.driver.id).then(() => processQueue())
  })

  // Koneksi kembali (event `online` ATAU request pertama yang berhasil
  // setelah gagal jaringan): kirim antrean segera, tanpa sisa jeda backoff.
  // Jeda singkat: event `online` sering datang sebelum koneksi benar-benar siap.
  let wasOnline = isOnline()
  let reconnectTimer: ReturnType<typeof setTimeout> | undefined
  subscribeNetworkStatus(() => {
    const online = isOnline()
    if (online && !wasOnline) {
      clearTimeout(reconnectTimer)
      reconnectTimer = setTimeout(
        () => void processQueue({ resetBackoff: true }),
        RECONNECT_DELAY_MS
      )
    }
    wasOnline = online
  })
  setConnectivityProbe(() => {
    void queryClient.refetchQueries({ queryKey: ["today-log"], type: "active" })
    void processQueue({ resetBackoff: true })
  })

  navigator.serviceWorker?.addEventListener("message", (event) => {
    const data: unknown = event.data
    if (
      typeof data === "object" &&
      data !== null &&
      (data as { type?: unknown }).type === QUEUE_SYNCED_MESSAGE
    ) {
      void reloadQueue()
      void queryClient.invalidateQueries({ queryKey: ["today-log"] })
    }
  })
}
