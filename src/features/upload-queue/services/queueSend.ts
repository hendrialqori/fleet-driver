import { isApiError, toApiError } from "@/shared/lib/api"
import { cacheKeys, saveCache } from "@/shared/lib/offlineCache"
import type { PhotoField, TodayLog, TodayLogResponse } from "@/shared/types/api"
import { formatDayKey, todayKeyWIB } from "@/shared/utils/datetime"

import type { QueueItem } from "../types"
import { list, remove, update } from "./queueStore"
import { postPhoto } from "./uploadApi"

// Inti pengirim antrean (SPEC C.5, docs/upload-flow.excalidraw), dipakai
// bersama oleh halaman (queueProcessor.ts) dan service worker (background.ts).
// Tidak boleh bergantung pada React, `window`, `document`, atau queryClient.
// - Satu proses dalam satu waktu lintas tab & SW: navigator.locks.
// - Satu request per item, berurutan.

const BACKOFF_MS = [5_000, 15_000, 60_000, 300_000]
export const QUEUE_LOCK_NAME = "upload-queue"

export const backoffDelay = (attempts: number) =>
  BACKOFF_MS[Math.min(Math.max(attempts, 1), BACKOFF_MS.length) - 1]

export const expiredMessage = (dayKey: string) =>
  `Foto dari ${formatDayKey(dayKey)} tidak bisa dikirim lagi. Hubungi admin fleet.`

export async function withQueueLock<T>(fn: () => Promise<T>): Promise<T> {
  if (typeof navigator !== "undefined" && navigator.locks) {
    return navigator.locks.request(QUEUE_LOCK_NAME, fn)
  }
  return fn()
}

export interface SendContext {
  driverId: number
  /** Log hari ini (untuk keputusan `plate_number`). */
  getLog: () => Promise<TodayLog | null>
  onSuccess?: (res: TodayLogResponse) => void
  onProgress?: (itemId: string, percent: number | null) => void
  /** Sinyal batal per item (mis. event `offline` di halaman). */
  createSignal?: () => { signal: AbortSignal; dispose: () => void }
  /** Kompres ulang untuk 413. `null` = tidak tersedia (service worker). */
  shrink: ((blob: Blob, field: PhotoField) => Promise<Blob | null>) | null
  /** true: abaikan jeda backoff (service worker; jadwal diatur browser). */
  ignoreBackoff?: boolean
}

/**
 * - `done`: tidak ada item yang bisa dikirim lagi sekarang.
 * - `retry`: berhenti karena jaringan/server; coba lagi nanti.
 * - `unauthorized`: token ditolak; item tetap di antrean.
 */
export type DrainResult = "done" | "retry" | "unauthorized"

type ItemOutcome = "next" | "skip" | "retry" | "unauthorized"

/** Normalisasi status lalu kirim item hari ini satu per satu. Panggil di dalam lock. */
export async function drainQueue(ctx: SendContext): Promise<DrainResult> {
  const today = todayKeyWIB()

  for (const item of await list()) {
    if (item.driverId !== ctx.driverId) continue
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

  const skipped = new Set<string>()
  while (true) {
    if (typeof navigator !== "undefined" && !navigator.onLine) return "retry"
    const now = Date.now()
    const next = (await list()).find(
      (i) =>
        i.driverId === ctx.driverId &&
        i.dayKey === todayKeyWIB() &&
        i.status === "pending" &&
        !skipped.has(i.id) &&
        (ctx.ignoreBackoff ||
          i.nextAttemptAt === null ||
          i.nextAttemptAt <= now)
    )
    if (!next) return "done"
    const outcome = await sendItem(next, ctx)
    if (outcome === "skip") skipped.add(next.id)
    if (outcome === "retry" || outcome === "unauthorized") return outcome
  }
}

async function sendItem(
  item: QueueItem,
  ctx: SendContext
): Promise<ItemOutcome> {
  await update(item.id, { status: "uploading", lastAttemptAt: Date.now() })
  ctx.onProgress?.(item.id, 0)
  const abort = ctx.createSignal?.()
  try {
    const log = await ctx.getLog()
    const res = await postPhoto(
      {
        field: item.field,
        blob: item.blob,
        takenAt: item.takenAt,
        // plate_number hanya pada upload pertama hari ini (log masih null).
        plateNumber: log ? null : item.plateNumber,
      },
      ctx.onProgress ? (pct) => ctx.onProgress?.(item.id, pct) : undefined,
      abort?.signal
    )
    ctx.onSuccess?.(res)
    await remove(item.id)
    saveCache(cacheKeys.today(item.driverId, item.dayKey), res)
    return "next"
  } catch (raw) {
    const error = isApiError(raw) ? raw : toApiError(raw)
    const attempts = item.attempts + 1
    switch (error.kind) {
      case "unauthorized":
        // Antrean tetap disimpan; sesi diakhiri oleh penangan 401.
        await update(item.id, { status: "pending" })
        return "unauthorized"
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
        return "retry"
      case "too_large":
        if (!item.shrunk) {
          if (!ctx.shrink) {
            // Service worker tidak bisa mengompres: biarkan untuk halaman.
            await update(item.id, { status: "pending", nextAttemptAt: null })
            return "skip"
          }
          const smaller = await ctx.shrink(item.blob, item.field)
          if (smaller) {
            await update(item.id, {
              status: "pending",
              blob: smaller,
              shrunk: true,
              nextAttemptAt: null,
            })
            return "next"
          }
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
      default: {
        const unknownKind: never = error.kind
        throw new Error(`Jenis error tidak dikenal: ${String(unknownKind)}`, {
          cause: raw,
        })
      }
    }
  } finally {
    abort?.dispose()
    ctx.onProgress?.(item.id, null)
  }
}
