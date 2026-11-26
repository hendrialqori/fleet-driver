import { useQuery } from "@tanstack/react-query"

import { useAuth } from "@/features/auth"
import { queryKeys } from "@/shared/lib/queryKeys"

import { fetchTodayLog } from "../services/reportApi"

export function useTodayLog() {
  const driverId = useAuth()?.driver.id ?? 0
  return useQuery({
    queryKey: queryKeys.todayLog(driverId),
    queryFn: fetchTodayLog,
    enabled: driverId > 0,
    staleTime: 30_000,
  })
}
