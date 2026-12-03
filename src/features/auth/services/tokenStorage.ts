import { clearSwAuth, saveSwAuth } from "@/shared/lib/swAuth"
import type { Driver, LoginResponse } from "@/shared/types/api"

// Token JWT + driver di localStorage `fleet.auth` (SPEC B.2), sebagai store kecil
// untuk `useSyncExternalStore`. Tidak ada refresh token: kedaluwarsa = login ulang.

const STORAGE_KEY = "fleet.auth"
const MAX_TIMEOUT = 2_147_483_647 // batas setTimeout (~24,8 hari)

export interface StoredAuth {
  token: string
  expiresAt: number // epoch ms
  driver: Driver
}

type Listener = () => void
const listeners = new Set<Listener>()

let cachedRaw: string | null | undefined
let cachedAuth: StoredAuth | null = null
// `getStoredAuth` dipanggil sangat sering (setiap render hook yang memakai
// `useAuth`, setiap request HTTP). Selama ada pelanggan, perubahan dari luar
// selalu lewat `emit` (simpan/hapus di tab ini, event `storage`, `recheck`),
// jadi localStorage cukup dibaca ulang setelah ditandai `stale`.
let stale = true
let expiryTimer: ReturnType<typeof setTimeout> | undefined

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

function parse(raw: string | null): StoredAuth | null {
  if (!raw) return null
  try {
    const value: unknown = JSON.parse(raw)
    if (typeof value !== "object" || value === null) return null
    const v = value as Record<string, unknown>
    if (
      typeof v.token !== "string" ||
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

function readRaw(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

function scheduleExpiry(auth: StoredAuth | null) {
  clearTimeout(expiryTimer)
  if (!auth || listeners.size === 0) return
  const ms = auth.expiresAt - Date.now()
  if (ms <= 0) return
  expiryTimer = setTimeout(emit, Math.min(ms + 1000, MAX_TIMEOUT))
}

function emit() {
  stale = true
  for (const listener of listeners) listener()
  scheduleExpiry(getStoredAuth())
}

/** Data tersimpan apa adanya (bisa sudah kedaluwarsa). Referensi stabil. */
export function getStoredAuth(): StoredAuth | null {
  // Tanpa pelanggan, tidak ada yang memberi tahu perubahan: selalu baca.
  if (!stale && listeners.size > 0) return cachedAuth
  stale = false
  const raw = readRaw()
  if (raw !== cachedRaw) {
    cachedRaw = raw
    cachedAuth = parse(raw)
  }
  return cachedAuth
}

export function isAuthValid(auth: StoredAuth | null): auth is StoredAuth {
  return auth !== null && auth.expiresAt > Date.now()
}

/** Auth yang masih berlaku, atau `null`. */
export function getValidAuth(): StoredAuth | null {
  const auth = getStoredAuth()
  return isAuthValid(auth) ? auth : null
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
  localStorage.setItem(STORAGE_KEY, JSON.stringify(auth))
  mirrorToServiceWorker(auth)
  emit()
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
  const auth = getStoredAuth()
  if (!auth || auth.driver.id !== driver.id) return
  const same =
    auth.driver.username === driver.username &&
    auth.driver.fullname === driver.fullname &&
    auth.driver.photo_url === driver.photo_url &&
    auth.driver.position === driver.position
  if (same) return
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...auth, driver }))
  emit()
}

export function clearAuth() {
  void clearSwAuth()
  if (readRaw() === null) return
  localStorage.removeItem(STORAGE_KEY)
  emit()
}

function handleStorage(event: StorageEvent) {
  if (event.key === STORAGE_KEY || event.key === null) emit()
}

// Token bisa dihapus manual (DevTools) tanpa event `storage` di tab yang sama:
// periksa ulang saat aplikasi kembali aktif atau online.
function recheck() {
  if (readRaw() !== cachedRaw) emit()
}
const RECHECK_EVENTS = ["focus", "online", "pageshow"] as const
function handleVisibility() {
  if (document.visibilityState === "visible") recheck()
}

export function subscribeAuth(listener: Listener): () => void {
  if (listeners.size === 0) {
    // Perubahan selama belum ada pelanggan tidak terpantau: baca ulang.
    stale = true
    window.addEventListener("storage", handleStorage)
    for (const e of RECHECK_EVENTS) window.addEventListener(e, recheck)
    document.addEventListener("visibilitychange", handleVisibility)
  }
  listeners.add(listener)
  scheduleExpiry(getStoredAuth())
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0) {
      window.removeEventListener("storage", handleStorage)
      for (const e of RECHECK_EVENTS) window.removeEventListener(e, recheck)
      document.removeEventListener("visibilitychange", handleVisibility)
      clearTimeout(expiryTimer)
    }
  }
}
