import { useSyncExternalStore } from "react"

import { getProgress, subscribeProgress } from "../services/uploadProgress"

/**
 * Progres (0–100) satu item antrean, atau `undefined`. Snapshot berupa angka,
 * jadi hanya komponen yang menampilkan persen item ini yang di-render ulang
 * setiap progres naik — bukan seluruh halaman Laporan / daftar antrean.
 */
export function useUploadProgress(id: string | undefined): number | undefined {
  const getSnapshot = () => (id === undefined ? undefined : getProgress()[id])
  return useSyncExternalStore(subscribeProgress, getSnapshot, getSnapshot)
}
