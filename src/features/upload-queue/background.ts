import { configureApiAuth } from "@/shared/lib/api"
import { clearSwAuth, readSwAuth } from "@/shared/lib/swAuth"
import { fetchTodayLog } from "@/shared/lib/todayLogApi"
import type { TodayLog } from "@/shared/types/api"

import {
  drainQueue,
  withQueueLock,
  type DrainResult,
} from "./services/queueSend"

// Entri publik kedua fitur upload-queue, KHUSUS service worker (src/sw.ts).
// Tidak mengimpor React / DOM; jangan impor index.ts dari service worker.

/**
 * Kirim antrean dari service worker (event `sync`). Memakai lock yang sama
 * dengan halaman, jadi tidak bentrok dengan app yang sedang terbuka.
 */
export async function runBackgroundUpload(): Promise<DrainResult> {
  const auth = await readSwAuth()
  if (!auth) return "done"

  configureApiAuth({
    getToken: () => auth.token,
    // 401: buang salinan token; antrean tetap disimpan. Halaman akan
    // mengarahkan ke /login saat dibuka (token di localStorage ikut ditolak).
    onUnauthorized: () => void clearSwAuth(),
  })

  // Log hari ini cukup diambil sekali; setelah upload pertama sukses, log ada.
  let known: TodayLog | null | undefined
  return withQueueLock(() =>
    drainQueue({
      driverId: auth.driverId,
      getLog: async () => {
        if (known === undefined) known = (await fetchTodayLog()).log
        return known
      },
      onSuccess: (res) => {
        known = res.log
      },
      // Kompres ulang butuh canvas DOM: item 413 diserahkan ke halaman.
      shrink: null,
      // Jadwal ulang diatur browser lewat Background Sync.
      ignoreBackoff: true,
    })
  )
}
