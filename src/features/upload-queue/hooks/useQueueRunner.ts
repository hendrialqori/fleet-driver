import { useEffect } from "react"

import { handOffToBackground, processQueue } from "../services/queueProcessor"

/**
 * Pemicu antrean (SPEC C.5): aplikasi dibuka dan kembali `visible` (jeda
 * backoff diabaikan: driver sedang melihat layar). Saat ke latar, sisa
 * antrean diserahkan ke service worker (Background Sync). Pemicu lain: item
 * baru masuk, timer backoff, dan koneksi kembali (setupUploadQueue).
 */
export function useQueueRunner() {
  useEffect(() => {
    void processQueue({ resetBackoff: true })
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        void processQueue({ resetBackoff: true })
      } else {
        void handOffToBackground()
      }
    }
    document.addEventListener("visibilitychange", onVisibility)
    return () => document.removeEventListener("visibilitychange", onVisibility)
  }, [])
}
