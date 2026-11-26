import { useQuery } from "@tanstack/react-query"

import { useAuth } from "@/features/auth"
import { queryKeys } from "@/shared/lib/queryKeys"

import { fetchVehicles } from "../services/vehicleApi"

export function useVehicles() {
  const driverId = useAuth()?.driver.id ?? 0
  return useQuery({
    queryKey: queryKeys.vehicles(driverId),
    queryFn: fetchVehicles,
    enabled: driverId > 0,
    staleTime: 10 * 60_000,
  })
}
