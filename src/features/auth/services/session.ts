import { configureApiAuth } from "@/shared/lib/api"
import { queryClient } from "@/shared/lib/queryClient"

import { clearAuth, getStoredAuth, getToken } from "./tokenStorage"

// Siklus hidup sesi. Fitur lain bisa mendaftarkan pembersihan tambahan
// (mis. cache offline per driver) lewat `onSessionEnd`. Antrean upload TIDAK
// dihapus saat sesi berakhir (SPEC C.6).

type SessionEndHandler = (driverId: number) => void
const sessionEndHandlers = new Set<SessionEndHandler>()

export function onSessionEnd(handler: SessionEndHandler): () => void {
  sessionEndHandlers.add(handler)
  return () => sessionEndHandlers.delete(handler)
}

/** Hapus token + cache data driver. ProtectedRoute lalu mengarahkan ke /login. */
export function endSession() {
  const driverId = getStoredAuth()?.driver.id
  clearAuth()
  queryClient.clear()
  if (driverId !== undefined) {
    for (const handler of sessionEndHandlers) handler(driverId)
  }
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
}
