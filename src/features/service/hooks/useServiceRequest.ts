import {
  useQuery,
  useQueryClient,
  type InfiniteData,
} from "@tanstack/react-query"

import { useAuth } from "@/features/auth"
import { queryKeys } from "@/shared/lib/queryKeys"
import type { Paginated, ServiceRequest } from "@/shared/types/api"

import { fetchServiceRequest } from "../services/serviceApi"

/** Detail pengajuan; tampil segera dari daftar (bila ada) sambil dimuat. */
export function useServiceRequest(id: number) {
  const driverId = useAuth()?.driver.id ?? 0
  const queryClient = useQueryClient()
  return useQuery({
    queryKey: queryKeys.serviceRequest(driverId, id),
    queryFn: () => fetchServiceRequest(id),
    enabled: driverId > 0 && Number.isInteger(id) && id > 0,
    staleTime: 30_000,
    placeholderData: () => {
      const lists = queryClient.getQueriesData<
        InfiniteData<Paginated<ServiceRequest>>
      >({ queryKey: queryKeys.serviceRequestLists(driverId) })
      for (const [, data] of lists) {
        for (const page of data?.pages ?? []) {
          const found = page.data.find((r) => r.id === id)
          if (found) return found
        }
      }
      return undefined
    },
  })
}
