import { configureApiAuth } from "@/shared/lib/api"
import { clearDriverCache } from "@/shared/lib/offlineCache"
import { queryClient } from "@/shared/lib/queryClient"

import {
  clearAuth,
  getStoredAuth,
  getToken,
  getValidAuth,
  mirrorToServiceWorker,
} from "./tokenStorage"

// Siklus hidup sesi. Antrean upload & draf TIDAK dihapus saat sesi berakhir
// (SPEC C.6); cache data server per driver dihapus (SPEC C.7).

/** Hapus token + cache data driver. ProtectedRoute lalu mengarahkan ke /login. */
export function endSession() {
  const driverId = getStoredAuth()?.driver.id
  clearAuth()
  queryClient.clear()
  if (driverId !== undefined) void clearDriverCache(driverId)
}

export const logout = endSession

let configured = false

/** Hubungkan klien HTTP ke token & penanganan 401. Panggil sekali saat start. */
export function setupAuth() {
  if (configured) return
  configured = true
  configureApiAuth({
    getToken,
    onUnauthorized: endSession,
  })
  // Driver yang login sebelum ada upload latar belakang: salin tokennya juga.
  const auth = getValidAuth()
  if (auth) mirrorToServiceWorker(auth)
}
