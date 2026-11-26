import { delMany, entries, set } from "idb-keyval"

import { todayKeyWIB } from "@/shared/utils/datetime"

import { fleetStore } from "./idb"

// Cache offline data server (SPEC C.7), tanpa library persist:
// IndexedDB `fleet-driver` / `cache`, key `cache:{driverId}:vehicles` dan
// `cache:{driverId}:today:{dayKey}`. Dimuat ke memori saat start (sebelum
// render) agar bisa dipakai sebagai `initialData` yang sinkron.

interface CacheEntry<T = unknown> {
  data: T
  savedAt: number // epoch ms
}

const store = fleetStore("cache")
const memory = new Map<string, CacheEntry>()

export const cacheKeys = {
  vehicles: (driverId: number) => `cache:${driverId}:vehicles`,
  today: (driverId: number, dayKey = todayKeyWIB()) =>
    `cache:${driverId}:today:${dayKey}`,
}

const driverPrefix = (driverId: number) => `cache:${driverId}:`

function isEntry(value: unknown): value is CacheEntry {
  return (
    typeof value === "object" &&
    value !== null &&
    "data" in value &&
    typeof (value as { savedAt?: unknown }).savedAt === "number"
  )
}

/** Muat cache driver ke memori; cache `today` hari lain dihapus. */
export async function hydrateOfflineCache(driverId: number): Promise<void> {
  try {
    const prefix = driverPrefix(driverId)
    const todayKey = cacheKeys.today(driverId)
    const stale: IDBValidKey[] = []
    for (const [key, value] of await entries<IDBValidKey, unknown>(store)) {
      if (typeof key !== "string" || !key.startsWith(prefix)) continue
      if (key.includes(":today:") && key !== todayKey) {
        stale.push(key)
      } else if (isEntry(value)) {
        memory.set(key, value)
      }
    }
    if (stale.length > 0) await delMany(stale, store)
  } catch {
    // IndexedDB tidak tersedia: jalan tanpa cache.
  }
}

/** Data cache (sinkron, dari memori) untuk `initialData`. */
export function getCached<T>(key: string): CacheEntry<T> | undefined {
  return memory.get(key) as CacheEntry<T> | undefined
}

export function saveCache<T>(key: string, data: T): void {
  const entry: CacheEntry<T> = { data, savedAt: Date.now() }
  memory.set(key, entry)
  void set(key, entry, store).catch(() => {})
}

/** Logout / 401: hapus semua `cache:{driverId}:*`. */
export async function clearDriverCache(driverId: number): Promise<void> {
  const prefix = driverPrefix(driverId)
  for (const key of [...memory.keys()]) {
    if (key.startsWith(prefix)) memory.delete(key)
  }
  try {
    const keys = (await entries<IDBValidKey, unknown>(store))
      .map(([k]) => k)
      .filter((k) => typeof k === "string" && k.startsWith(prefix))
    if (keys.length > 0) await delMany(keys, store)
  } catch {
    // abaikan
  }
}
