import { del, delMany, entries, get, set } from "idb-keyval"

import { fleetStore } from "@/shared/lib/idb"

import type { QueueItem } from "../types"

// Antrean upload (SPEC C.5): IndexedDB `fleet-driver` / `upload-queue`, key = id.
// Snapshot di memori untuk `useSyncExternalStore`; tab lain diberi tahu lewat
// BroadcastChannel agar memuat ulang.

const store = fleetStore("upload-queue")
const listeners = new Set<() => void>()
const channel =
  typeof BroadcastChannel === "undefined"
    ? null
    : new BroadcastChannel("fleet-upload-queue")

let snapshot: readonly QueueItem[] = []
let loadPromise: Promise<void> | undefined

function isQueueItem(value: unknown): value is QueueItem {
  if (typeof value !== "object" || value === null) return false
  const v = value as Record<string, unknown>
  return (
    v.kind === "photo" &&
    typeof v.id === "string" &&
    typeof v.driverId === "number" &&
    typeof v.dayKey === "string" &&
    typeof v.field === "string" &&
    v.blob instanceof Blob
  )
}

const byCreatedAt = (a: QueueItem, b: QueueItem) => a.createdAt - b.createdAt

function emit(broadcast = true) {
  for (const listener of listeners) listener()
  if (broadcast) channel?.postMessage("changed")
}

/** Baca langsung dari IndexedDB (sumber kebenaran lintas tab). */
export async function list(): Promise<QueueItem[]> {
  const all = await entries<IDBValidKey, unknown>(store)
  return all
    .map(([, v]) => v)
    .filter(isQueueItem)
    .sort(byCreatedAt)
}

export function reloadQueue(broadcast = false): Promise<void> {
  const run = list().then((items) => {
    snapshot = items
    emit(broadcast)
  })
  loadPromise = run.catch(() => {
    // IndexedDB tidak tersedia: antrean kosong.
  })
  return loadPromise
}

channel?.addEventListener("message", () => void reloadQueue(false))

export function getQueueSnapshot(): readonly QueueItem[] {
  return snapshot
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  if (!loadPromise) void reloadQueue()
  return () => listeners.delete(listener)
}

/**
 * Tambah item. Satu item per field: item `pending`/`failed`/`expired` untuk
 * field yang sama (driver & hari yang sama) diganti; item yang sedang
 * `uploading` dibiarkan selesai, lalu item baru menyusul (foto terbaru menang).
 */
export async function enqueue(item: QueueItem): Promise<void> {
  const current = await list()
  const replaced = current.filter(
    (i) =>
      i.driverId === item.driverId &&
      i.dayKey === item.dayKey &&
      i.field === item.field &&
      i.status !== "uploading"
  )
  if (replaced.length > 0) {
    await delMany(
      replaced.map((i) => i.id),
      store
    )
  }
  await set(item.id, item, store)
  await reloadQueue(true)
}

export async function update(
  id: string,
  patch: Partial<Omit<QueueItem, "id" | "kind">>
): Promise<QueueItem | undefined> {
  const value = await get<unknown>(id, store)
  if (!isQueueItem(value)) return undefined
  const next: QueueItem = { ...value, ...patch }
  await set(id, next, store)
  snapshot = snapshot.map((i) => (i.id === id ? next : i))
  emit()
  return next
}

export async function remove(id: string): Promise<void> {
  await del(id, store)
  snapshot = snapshot.filter((i) => i.id !== id)
  emit()
}

/** Hapus item milik driver lain (saat driver berbeda login). */
export async function removeOtherDrivers(driverId: number): Promise<void> {
  const others = (await list()).filter((i) => i.driverId !== driverId)
  if (others.length === 0) return
  await delMany(
    others.map((i) => i.id),
    store
  )
  await reloadQueue(true)
}
