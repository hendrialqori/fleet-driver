import { useEffect } from "react"
import { toast } from "sonner"

import { reloadDrafts, takeRemovedStaleCount } from "../services/draftStore"

/**
 * Saat aplikasi dibuka dan kembali terlihat: muat ulang draf, hapus draf hari
 * lama, beri tahu driver (SPEC C.1).
 */
export function useDraftMaintenance() {
  useEffect(() => {
    const run = () =>
      reloadDrafts().then(() => {
        if (takeRemovedStaleCount() > 0) {
          toast.info("Draf foto kemarin dihapus karena belum disimpan")
        }
      })
    void run()
    const onVisible = () => {
      if (document.visibilityState === "visible") void run()
    }
    document.addEventListener("visibilitychange", onVisible)
    return () => document.removeEventListener("visibilitychange", onVisible)
  }, [])
}
