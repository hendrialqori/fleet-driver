import { getValidAuth } from "@/features/auth"
import { requestBackgroundSync } from "@/shared/lib/backgroundSync"
import { queryClient } from "@/shared/lib/queryClient"
import { queryKeys } from "@/shared/lib/queryKeys"
import { fetchTodayLog } from "@/shared/lib/todayLogApi"
import type { TodayLogResponse } from "@/shared/types/api"
import { compressImage } from "@/shared/utils/compressImage"
import { todayKeyWIB } from "@/shared/utils/datetime"

import type { QueueItem } from "../types"
import { list, update } from "./queueStore"
import { drainQueue, withQueueLock, type SendContext } from "./queueSend"
import { setProgress } from "./uploadProgress"

// Pengirim antrean di halaman (SPEC C.5). Logika kirim ada di queueSend.ts
// (dipakai bersama service worker). Di sini: pemicu, timer backoff, dan
// pendaftaran Background Sync agar antrean tetap terkirim setelah app ditutup.

let running = false
let rerun = false
let resetBackoff = false
let timer: ReturnType<typeof setTimeout> | undefined

export interface ProcessOptions {
  /**
   * Koneksi baru kembali: jeda backoff item yang menunggu diabaikan, agar
   * foto langsung dikirim (bukan menunggu sisa jeda sampai 5 menit).
   */
  resetBackoff?: boolean
}

/** Picu pemrosesan. Aman dipanggil berkali-kali. */
export function processQueue(options: ProcessOptions = {}): Promise<void> {
  if (options.resetBackoff) resetBackoff = true
  if (running) {
    rerun = true
    return Promise.resolve()
  }
  running = true
  clearTimeout(timer)
  const run = async () => {
    do {
      rerun = false
      await withQueueLock(runOnce)
    } while (rerun)
  }
  return run()
    .catch(() => {
      // Error tak terduga (mis. IndexedDB): coba lagi lewat pemicu berikutnya.
    })
    .finally(() => {
      running = false
      void scheduleNext()
    })
}

async function currentLog(driverId: number) {
  const key = queryKeys.todayLog(driverId)
  const cached = queryClient.getQueryData<TodayLogResponse>(key)
  if (cached) return cached.log
  const fresh = await queryClient.fetchQuery({
    queryKey: key,
    queryFn: fetchTodayLog,
  })
  return fresh.log
}

function pageContext(driverId: number): SendContext {
  return {
    driverId,
    getLog: () => currentLog(driverId),
    onSuccess: (res) => {
      const key = queryKeys.todayLog(driverId)
      // GET yang dimulai sebelum upload ini selesai (mis. refetch saat online
      // kembali) membawa data lama: batalkan agar tidak menimpa respons POST.
      void queryClient.cancelQueries({ queryKey: key })
      queryClient.setQueryData(key, res)
    },
    onProgress: setProgress,
    // Sinyal hilang di tengah upload: batalkan segera (jangan tunggu timeout)
    // supaya item kembali `pending`.
    createSignal: () => {
      const controller = new AbortController()
      const abort = () => controller.abort()
      window.addEventListener("offline", abort)
      return {
        signal: controller.signal,
        dispose: () => window.removeEventListener("offline", abort),
      }
    },
    shrink: (blob, field) =>
      compressImage(blob, {
        maxSide: 1280,
        quality: 0.7,
        name: `${field}.jpg`,
      }).catch(() => null),
  }
}

/** Satu putaran. Berjalan di dalam lock: item dibaca ulang dari IndexedDB. */
async function runOnce() {
  const auth = getValidAuth()
  if (!auth) return
  if (resetBackoff) {
    resetBackoff = false
    for (const item of await list()) {
      if (
        item.driverId === auth.driver.id &&
        item.status === "pending" &&
        item.nextAttemptAt !== null
      ) {
        await update(item.id, { nextAttemptAt: null })
      }
    }
  }
  await drainQueue(pageContext(auth.driver.id))
}

/** Timer untuk item yang menunggu backoff + Background Sync untuk sisa antrean. */
async function scheduleNext() {
  clearTimeout(timer)
  const auth = getValidAuth()
  if (!auth) return
  let items: QueueItem[]
  try {
    items = await list()
  } catch {
    return
  }
  const pending = items.filter(
    (i) =>
      i.driverId === auth.driver.id &&
      i.dayKey === todayKeyWIB() &&
      i.status === "pending"
  )
  if (pending.length === 0) return
  // Masih ada yang belum terkirim (offline / server gagal): minta browser
  // membangunkan service worker saat koneksi kembali, walau app ditutup.
  requestBackgroundSync()
  const waits = pending
    .filter((i) => i.nextAttemptAt !== null)
    .map((i) => i.nextAttemptAt as number)
  if (waits.length === 0) return
  const delay = Math.max(0, Math.min(...waits) - Date.now())
  timer = setTimeout(() => void processQueue(), delay + 50)
}

/**
 * App ke latar / ditutup: bila antrean hari ini belum habis, daftarkan
 * Background Sync supaya service worker meneruskan pengiriman (SW melewati
 * sync selama app tampil di layar).
 */
export async function handOffToBackground() {
  const auth = getValidAuth()
  if (!auth) return
  try {
    const today = todayKeyWIB()
    const pending = (await list()).some(
      (i) =>
        i.driverId === auth.driver.id &&
        i.dayKey === today &&
        (i.status === "pending" || i.status === "uploading")
    )
    if (pending) requestBackgroundSync()
  } catch {
    // IndexedDB tidak tersedia: antrean dikirim saat app dibuka lagi.
  }
}

/** Ulangi satu item sekarang (gagal / menunggu backoff). */
export async function retryItem(id: string) {
  await update(id, { status: "pending", nextAttemptAt: null })
  await processQueue()
}

/** "Coba kirim sekarang": semua item hari ini yang belum terkirim. */
export async function retryAll() {
  const auth = getValidAuth()
  if (!auth) return
  const today = todayKeyWIB()
  for (const item of await list()) {
    if (
      item.driverId === auth.driver.id &&
      item.dayKey === today &&
      (item.status === "failed" ||
        (item.status === "pending" && item.nextAttemptAt !== null))
    ) {
      await update(item.id, { status: "pending", nextAttemptAt: null })
    }
  }
  await processQueue()
}
