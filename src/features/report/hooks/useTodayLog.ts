import { useQuery } from "@tanstack/react-query"

import { useAuth } from "@/features/auth"
import { cacheKeys, getCached, saveCache } from "@/shared/lib/offlineCache"
import { queryKeys } from "@/shared/lib/queryKeys"
import type { TodayLogResponse } from "@/shared/types/api"

import { fetchTodayLog } from "../services/reportApi"

/** Log hari ini; tampil segera dari cache offline, lalu refetch saat online. */
export function useTodayLog() {
  const driverId = useAuth()?.driver.id ?? 0
  const cacheKey = cacheKeys.today(driverId)
  return useQuery({
    queryKey: queryKeys.todayLog(driverId),
    queryFn: async () => {
      const data = await fetchTodayLog()
      saveCache(cacheKey, data)
      return data
    },
    enabled: driverId > 0,
    // Selalu cek ulang saat halaman dibuka; cache tampil dulu (SPEC C.7).
    staleTime: 0,
    initialData: () => getCached<TodayLogResponse>(cacheKey)?.data,
    initialDataUpdatedAt: () => getCached(cacheKey)?.savedAt,
  })
}
