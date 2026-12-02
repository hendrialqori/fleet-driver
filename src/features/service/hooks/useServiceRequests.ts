import { useInfiniteQuery } from "@tanstack/react-query"

import { useAuth } from "@/features/auth"
import { queryKeys } from "@/shared/lib/queryKeys"

import { fetchServiceRequests } from "../services/serviceApi"
import type { ServiceListScope } from "../types"

/** Daftar pengajuan (20/halaman) dengan "Muat lagi". */
export function useServiceRequests(scope: ServiceListScope, enabled = true) {
  const driverId = useAuth()?.driver.id ?? 0
  return useInfiniteQuery({
    queryKey: queryKeys.serviceRequests(driverId, scope),
    queryFn: ({ pageParam }) => fetchServiceRequests(scope, pageParam),
    initialPageParam: 1,
    getNextPageParam: (last) =>
      last.current_page < last.last_page ? last.current_page + 1 : undefined,
    enabled: enabled && driverId > 0,
    // Status bisa berubah oleh orang lain (approve): segarkan saat kembali
    // ke app, tapi tidak setiap pindah halaman.
    staleTime: 30_000,
  })
}
