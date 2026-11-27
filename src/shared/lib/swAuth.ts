import { del, get, set } from "idb-keyval"

import { fleetStore } from "./idb"

// Salinan token untuk service worker (Background Sync). Service worker tidak
// bisa membaca localStorage, jadi token yang sama disalin ke IndexedDB
// `fleet-driver` / `cache`, key `sw-auth`. Sumber kebenaran tetap localStorage
// (features/auth/services/tokenStorage.ts); salinan ini ikut dihapus saat
// logout / 401.

export interface SwAuth {
  token: string
  expiresAt: number // epoch ms
  driverId: number
}

const KEY = "sw-auth"
const store = fleetStore("cache")

function isSwAuth(value: unknown): value is SwAuth {
  if (typeof value !== "object" || value === null) return false
  const v = value as Record<string, unknown>
  return (
    typeof v.token === "string" &&
    typeof v.expiresAt === "number" &&
    typeof v.driverId === "number"
  )
}

export function saveSwAuth(auth: SwAuth): Promise<void> {
  return set(KEY, auth, store).catch(() => {})
}

export function clearSwAuth(): Promise<void> {
  return del(KEY, store).catch(() => {})
}

/** Token yang masih berlaku, atau `null`. */
export async function readSwAuth(): Promise<SwAuth | null> {
  try {
    const value = await get<unknown>(KEY, store)
    return isSwAuth(value) && value.expiresAt > Date.now() ? value : null
  } catch {
    return null
  }
}
