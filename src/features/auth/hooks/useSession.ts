import { useQuery } from "@tanstack/react-query"
import { useEffect } from "react"

import { queryKeys } from "@/shared/lib/queryKeys"
import type { Driver } from "@/shared/types/api"

import { fetchMe } from "../services/authApi"
import { updateStoredDriver } from "../services/tokenStorage"
import { useAuth } from "./useAuth"

export const meQueryKey = queryKeys.me

/**
 * Driver yang sedang login. Data dari localStorage tampil segera, lalu
 * `GET /me` di latar. Error jaringan tidak me-logout (SPEC C.2); 401 ditangani
 * interceptor.
 */
export function useSession(): { driver: Driver | null; isFetching: boolean } {
  const auth = useAuth()
  const query = useQuery({
    queryKey: meQueryKey,
    queryFn: fetchMe,
    enabled: auth !== null,
    initialData: auth ? { driver: auth.driver } : undefined,
    initialDataUpdatedAt: 0,
    staleTime: 5 * 60_000,
  })

  const fetched = query.data?.driver
  useEffect(() => {
    if (fetched) updateStoredDriver(fetched)
  }, [fetched])

  return {
    driver: auth ? (fetched ?? auth.driver) : null,
    isFetching: query.isFetching,
  }
}
