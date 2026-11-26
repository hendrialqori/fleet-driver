import { getValidAuth } from "@/features/auth"
import { isApiError, toApiError } from "@/shared/lib/api"
import { queryClient } from "@/shared/lib/queryClient"
import { queryKeys } from "@/shared/lib/queryKeys"
import { fetchTodayLog } from "@/shared/lib/todayLogApi"
import type { TodayLogResponse } from "@/shared/types/api"
import { compressImage } from "@/shared/utils/compressImage"
import { formatDayKey, todayKeyWIB } from "@/shared/utils/datetime"

import type { QueueItem } from "../types"
import { list, update, remove } from "./queueStore"
import { postPhoto } from "./uploadApi"
import { setProgress } from "./uploadProgress"

// Pengirim antrean (SPEC C.5, docs/upload-flow.excalidraw).
// - Satu proses dalam satu waktu: flag memori + navigator.locks (lintas tab).
// - Satu request per item, berurutan.

const BACKOFF_MS = [5_000, 15_000, 60_000, 300_000]
const LOCK_NAME = "upload-queue"

export const backoffDelay = (attempts: number) =>
  BACKOFF_MS[Math.min(Math.max(attempts, 1), BACKOFF_MS.length) - 1]

export const expiredMessage = (dayKey: string) =>
  `Foto dari ${formatDayKey(dayKey)} tidak bisa dikirim lagi. Hubungi admin fleet.`

type UploadedHandler = (driverId: number, res: TodayLogResponse) => void
const uploadedHandlers = new Set<UploadedHandler>()

/** Dipanggil setiap foto sukses terkirim (mis. simpan cache offline). */
export function onUploaded(handler: UploadedHandler): () => void {
  uploadedHandlers.add(handler)
  return () => uploadedHandlers.delete(handler)
}

let running = false
let rerun = false
let timer: ReturnType<typeof setTimeout> | undefined

/** Picu pemrosesan. Aman dipanggil berkali-kali. */
export function processQueue(): Promise<void> {
  if (running) {
    rerun = true
    return Promise.resolve()
  }
  running = true
  clearTimeout(timer)
  const run = async () => {
    do {
      rerun = false
      await withLock(runOnce)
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

async function withLock(fn: () => Promise<void>) {
  if (typeof navigator !== "undefined" && navigator.locks) {
    await navigator.locks.request(LOCK_NAME, fn)
  } else {
    await fn()
  }
}

/** Satu putaran. Berjalan di dalam lock: item dibaca ulang dari IndexedDB. */
async function runOnce() {
  const auth = getValidAuth()
  if (!auth) return
  const driverId = auth.driver.id
  const today = todayKeyWIB()

  for (const item of await list()) {
    if (item.driverId !== driverId) continue
    // Tertinggal `uploading` (app ditutup di tengah / tab lain mati): kembalikan.
    // Aman karena pengirim selalu memegang lock ini.
    if (item.status === "uploading") {
      await update(item.id, { status: "pending" })
    }
    // Ganti hari: jangan kirim (akan masuk ke log hari berikutnya).
    if (item.dayKey !== today && item.status !== "expired") {
      await update(item.id, {
        status: "expired",
        lastError: expiredMessage(item.dayKey),
        nextAttemptAt: null,
      })
    }
  }

  while (true) {
    if (typeof navigator !== "undefined" && !navigator.onLine) return
    const now = Date.now()
    const next = (await list()).find(
      (i) =>
        i.driverId === driverId &&
        i.dayKey === todayKeyWIB() &&
        i.status === "pending" &&
        (i.nextAttemptAt === null || i.nextAttemptAt <= now)
    )
    if (!next) return
    const outcome = await sendItem(next, driverId)
    if (outcome === "stop") return
  }
}

type Outcome = "next" | "stop"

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

async function sendItem(item: QueueItem, driverId: number): Promise<Outcome> {
  const startedAt = Date.now()
  await update(item.id, { status: "uploading", lastAttemptAt: startedAt })
  setProgress(item.id, 0)
  // Sinyal hilang di tengah upload: batalkan segera (jangan tunggu timeout)
  // supaya item kembali `pending`.
  const controller = new AbortController()
  const abortOnOffline = () => controller.abort()
  window.addEventListener("offline", abortOnOffline)
  try {
    const log = await currentLog(driverId)
    const res = await postPhoto(
      {
        field: item.field,
        blob: item.blob,
        takenAt: item.takenAt,
        // plate_number hanya pada upload pertama hari ini (log masih null).
        plateNumber: log ? null : item.plateNumber,
      },
      (pct) => setProgress(item.id, pct),
      controller.signal
    )
    queryClient.setQueryData(queryKeys.todayLog(driverId), res)
    await remove(item.id)
    for (const handler of uploadedHandlers) handler(driverId, res)
    return "next"
  } catch (raw) {
    const error = isApiError(raw) ? raw : toApiError(raw)
    const attempts = item.attempts + 1
    switch (error.kind) {
      case "unauthorized":
        // Antrean tetap disimpan; interceptor mengarahkan ke login.
        await update(item.id, { status: "pending" })
        return "stop"
      case "network":
      case "server":
        await update(item.id, {
          status: "pending",
          attempts,
          lastError:
            error.kind === "network"
              ? "Tidak ada sinyal"
              : "server tidak merespons",
          nextAttemptAt: Date.now() + backoffDelay(attempts),
        })
        return "stop"
      case "too_large":
        if (!item.shrunk) {
          const smaller = await compressImage(item.blob, {
            maxSide: 1280,
            quality: 0.7,
            name: `${item.field}.jpg`,
          })
          await update(item.id, {
            status: "pending",
            blob: smaller,
            shrunk: true,
            nextAttemptAt: null,
          })
          return "next"
        }
        await update(item.id, {
          status: "failed",
          attempts,
          lastError: error.message,
          nextAttemptAt: null,
        })
        return "next"
      case "validation": {
        const receiptTime = error.fieldErrors.fuel_receipt_uploaded_at
        await update(item.id, {
          status: "failed",
          attempts,
          lastError: receiptTime
            ? `${error.message} Hubungi admin fleet untuk memperbaiki log.`
            : error.message,
          nextAttemptAt: null,
        })
        return "next"
      }
    }
  } finally {
    window.removeEventListener("offline", abortOnOffline)
    setProgress(item.id, null)
  }
}

/** Timer untuk item yang menunggu backoff. */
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
  const waits = items
    .filter(
      (i) =>
        i.driverId === auth.driver.id &&
        i.status === "pending" &&
        i.nextAttemptAt !== null
    )
    .map((i) => i.nextAttemptAt as number)
  if (waits.length === 0) return
  const delay = Math.max(0, Math.min(...waits) - Date.now())
  timer = setTimeout(() => void processQueue(), delay + 50)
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
