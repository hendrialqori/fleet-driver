import { useQuery } from "@tanstack/react-query"

import { useAuth } from "@/features/auth"
import { cacheKeys, getCached, saveCache } from "@/shared/lib/offlineCache"
import { queryKeys } from "@/shared/lib/queryKeys"
import type { VehiclesResponse } from "@/shared/types/api"

import { fetchVehicles } from "../services/vehicleApi"

/** Daftar kendaraan; di-cache offline supaya tetap bisa dipilih tanpa sinyal. */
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
    staleTime: 10 * 60_000,
    initialData: () => getCached<VehiclesResponse>(cacheKey)?.data,
    initialDataUpdatedAt: () => getCached(cacheKey)?.savedAt,
  })
}
