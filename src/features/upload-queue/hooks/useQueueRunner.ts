import { useEffect } from "react"

import { processQueue } from "../services/queueProcessor"

/**
 * Pemicu antrean (SPEC C.5): aplikasi dibuka, event `online`, kembali
 * `visible`. Pemicu lain: item baru masuk dan timer backoff (di processor).
 */
export function useQueueRunner() {
  useEffect(() => {
    void processQueue()
    const onOnline = () => void processQueue()
    const onVisible = () => {
      if (document.visibilityState === "visible") void processQueue()
    }
    window.addEventListener("online", onOnline)
    document.addEventListener("visibilitychange", onVisible)
    return () => {
      window.removeEventListener("online", onOnline)
      document.removeEventListener("visibilitychange", onVisible)
    }
  }, [])
}
