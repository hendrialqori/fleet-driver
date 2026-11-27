import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useSyncExternalStore } from "react"

import { useAuth } from "@/features/auth"
import { cacheKeys, getCached, saveCache } from "@/shared/lib/offlineCache"
import { queryKeys } from "@/shared/lib/queryKeys"

import { fetchVehicles } from "../services/vehicleApi"

// Waktu sinkron terakhir hanya berubah lewat hook ini; cukup diberi tahu lokal.
const listeners = new Set<() => void>()
const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** "Sinkronkan kendaraan": ambil ulang `GET /vehicles` dan simpan di HP. */
export function useSyncVehicles() {
  const driverId = useAuth()?.driver.id ?? 0
  const queryClient = useQueryClient()
  const cacheKey = cacheKeys.vehicles(driverId)

  const syncedAt = useSyncExternalStore(
    subscribe,
    () => getCached(cacheKey)?.savedAt ?? null
  )

  const mutation = useMutation({
    mutationFn: fetchVehicles,
    onSuccess: (data) => {
      saveCache(cacheKey, data)
      queryClient.setQueryData(queryKeys.vehicles(driverId), data)
      for (const listener of listeners) listener()
    },
  })

  return {
    sync: mutation.mutateAsync,
    syncing: mutation.isPending,
    /** Epoch ms data armada terakhir disimpan, `null` bila belum pernah. */
    syncedAt,
  }
}
