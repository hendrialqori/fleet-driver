import { useQuery } from "@tanstack/react-query"

import { useAuth } from "@/features/auth"
import { cacheKeys, getCached, saveCache } from "@/shared/lib/offlineCache"
import { queryKeys } from "@/shared/lib/queryKeys"
import type { VehiclesResponse } from "@/shared/types/api"

import { fetchVehicles } from "../services/vehicleApi"

/**
 * Daftar kendaraan. Data armada jarang berubah, jadi hanya diambil sekali
 * (saat belum ada di HP) lalu disimpan di IndexedDB. Tidak di-refetch
 * otomatis; diperbarui manual lewat "Sinkronkan kendaraan" di Akun
 * (`useSyncVehicles`). Cache dihapus saat logout / 401.
 */
export function useVehicles() {
  const driverId = useAuth()?.driver.id ?? 0
  const cacheKey = cacheKeys.vehicles(driverId)
  return useQuery({
    queryKey: queryKeys.vehicles(driverId),
    queryFn: async () => {
      const data = await fetchVehicles()
      saveCache(cacheKey, data)
      return data
    },
    enabled: driverId > 0,
    staleTime: Infinity,
    gcTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    initialData: () => getCached<VehiclesResponse>(cacheKey)?.data,
    initialDataUpdatedAt: () => getCached(cacheKey)?.savedAt,
  })
}
