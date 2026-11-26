import { del, delMany, entries, set } from "idb-keyval"

import { fleetStore } from "@/shared/lib/idb"
import type { PhotoField } from "@/shared/types/api"
import type { PhotoSource } from "@/shared/types/photo"
import { todayKeyWIB } from "@/shared/utils/datetime"

// Draf foto (SPEC C.1): IndexedDB `fleet-driver` / `drafts`,
// key `{driverId}:{dayKey}:{field}`. Draf belum masuk antrean sebelum Simpan.

export interface DraftRecord {
  driverId: number
  dayKey: string
  field: PhotoField
  blob: Blob
  source: PhotoSource
  takenAt: string // ISO +07:00
}

const store = fleetStore("drafts")
const listeners = new Set<() => void>()

let snapshot: readonly DraftRecord[] = []
let loadPromise: Promise<void> | undefined
let removedStale = 0

export const draftKey = (driverId: number, dayKey: string, field: PhotoField) =>
  `${driverId}:${dayKey}:${field}`

function emit() {
  for (const listener of listeners) listener()
}

function isDraft(value: unknown): value is DraftRecord {
  if (typeof value !== "object" || value === null) return false
  const v = value as Record<string, unknown>
  return (
    typeof v.driverId === "number" &&
    typeof v.dayKey === "string" &&
    typeof v.field === "string" &&
    v.blob instanceof Blob &&
    typeof v.takenAt === "string"
  )
}

/** Muat ulang dari IndexedDB; draf hari lain dihapus. */
export function reloadDrafts(): Promise<void> {
  const run = (async () => {
    const all = await entries<IDBValidKey, unknown>(store)
    const today = todayKeyWIB()
    const fresh: DraftRecord[] = []
    const stale: IDBValidKey[] = []
    for (const [key, value] of all) {
      if (isDraft(value) && value.dayKey === today) fresh.push(value)
      else stale.push(key)
    }
    if (stale.length > 0) {
      await delMany(stale, store)
      removedStale += stale.length
    }
    snapshot = fresh
    emit()
  })()
  loadPromise = run.catch(() => {
    // IndexedDB tidak tersedia (mis. mode privat lama): jalan tanpa draf.
  })
  return loadPromise
}

export function getDraftsSnapshot(): readonly DraftRecord[] {
  return snapshot
}

export function subscribeDrafts(listener: () => void): () => void {
  listeners.add(listener)
  if (!loadPromise) void reloadDrafts()
  return () => listeners.delete(listener)
}

export async function putDraft(draft: DraftRecord): Promise<void> {
  const key = draftKey(draft.driverId, draft.dayKey, draft.field)
  await set(key, draft, store)
  snapshot = [
    ...snapshot.filter((d) => draftKey(d.driverId, d.dayKey, d.field) !== key),
    draft,
  ]
  emit()
}

export async function removeDraft(
  driverId: number,
  dayKey: string,
  field: PhotoField
): Promise<void> {
  const key = draftKey(driverId, dayKey, field)
  await del(key, store)
  snapshot = snapshot.filter(
    (d) => draftKey(d.driverId, d.dayKey, d.field) !== key
  )
  emit()
}

/** Jumlah draf hari lama yang dihapus sejak panggilan terakhir (untuk toast). */
export function takeRemovedStaleCount(): number {
  const n = removedStale
  removedStale = 0
  return n
}
