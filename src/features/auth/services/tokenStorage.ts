import { clearSwAuth, saveSwAuth } from "@/shared/lib/swAuth"
import type { Driver, LoginResponse } from "@/shared/types/api"

// Token JWT + driver di localStorage `fleet.auth` (SPEC B.2), sebagai store kecil
// untuk `useSyncExternalStore`: dibaca sekali saat start, lalu disimpan di
// memori. Tidak ada refresh token: kedaluwarsa = login ulang (dicek saat
// render lewat `isAuthValid`, dan server membalas 401).

const STORAGE_KEY = "fleet.auth"

export interface StoredAuth {
  token: string
  expiresAt: number // epoch ms
  driver: Driver
}

const listeners = new Set<() => void>()

function isDriver(value: unknown): value is Driver {
  if (typeof value !== "object" || value === null) return false
  const d = value as Record<string, unknown>
  return (
    typeof d.id === "number" &&
    typeof d.username === "string" &&
    typeof d.fullname === "string" &&
    (d.photo_url === null || typeof d.photo_url === "string")
  )
}

function readStored(): StoredAuth | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const v = JSON.parse(raw) as Record<string, unknown> | null
    if (
      typeof v?.token !== "string" ||
      typeof v.expiresAt !== "number" ||
      !isDriver(v.driver)
    ) {
      return null
    }
    return { token: v.token, expiresAt: v.expiresAt, driver: v.driver }
  } catch {
    return null
  }
}

let current = readStored()

function write(next: StoredAuth | null) {
  current = next
  if (next) localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  else localStorage.removeItem(STORAGE_KEY)
  for (const listener of listeners) listener()
}

/** Data tersimpan apa adanya (bisa sudah kedaluwarsa). Referensi stabil. */
export function getStoredAuth(): StoredAuth | null {
  return current
}

export function isAuthValid(auth: StoredAuth | null): auth is StoredAuth {
  return auth !== null && auth.expiresAt > Date.now()
}

/** Auth yang masih berlaku, atau `null`. */
export function getValidAuth(): StoredAuth | null {
  return isAuthValid(current) ? current : null
}

export function getToken(): string | null {
  return getValidAuth()?.token ?? null
}

export function saveLogin(res: LoginResponse) {
  const auth: StoredAuth = {
    token: res.token,
    expiresAt: Date.now() + res.expires_in * 1000,
    driver: res.driver,
  }
  mirrorToServiceWorker(auth)
  write(auth)
}

/** Salin token ke IndexedDB untuk upload latar belakang (service worker). */
export function mirrorToServiceWorker(auth: StoredAuth) {
  void saveSwAuth({
    token: auth.token,
    expiresAt: auth.expiresAt,
    driverId: auth.driver.id,
  })
}

/** Perbarui data driver (dari GET /me) tanpa mengubah token. */
export function updateStoredDriver(driver: Driver) {
  if (!current || current.driver.id !== driver.id) return
  const d = current.driver
  const same =
    d.username === driver.username &&
    d.fullname === driver.fullname &&
    d.photo_url === driver.photo_url &&
    d.position === driver.position
  if (!same) write({ ...current, driver })
}

export function clearAuth() {
  void clearSwAuth()
  if (current) write(null)
}

// Login/logout di tab lain.
function handleStorage(event: StorageEvent) {
  if (event.key !== STORAGE_KEY && event.key !== null) return
  current = readStored()
  for (const listener of listeners) listener()
}

export function subscribeAuth(listener: () => void): () => void {
  if (listeners.size === 0) window.addEventListener("storage", handleStorage)
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0) {
      window.removeEventListener("storage", handleStorage)
    }
  }
}
