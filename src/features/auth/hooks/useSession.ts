import { useQuery } from "@tanstack/react-query"
import { useEffect } from "react"

import { queryKeys } from "@/shared/lib/queryKeys"
import type { Driver } from "@/shared/types/api"

import { fetchMe } from "../services/authApi"
import { updateStoredDriver } from "../services/tokenStorage"
import { useAuth } from "./useAuth"

export const meQueryKey = queryKeys.me

/**
 * Driver yang sedang login. Data dari localStorage tampil segera; `GET /me`
 * hanya sekali per app dibuka (profil jarang berubah, dan sesi sudah dicek
 * lewat 401 di request lain). Setelah login tidak dipanggil sama sekali:
 * datanya diisi dari respons `/login`. Tanpa refetch saat fokus/online/pindah
 * halaman; bila gagal (offline), dicoba lagi saat halaman berikutnya dibuka.
 * Error jaringan tidak me-logout (SPEC C.2); 401 ditangani interceptor.
 */
export function useSession(): { driver: Driver | null; isFetching: boolean } {
  const auth = useAuth()
  const query = useQuery({
    queryKey: meQueryKey,
    queryFn: fetchMe,
    enabled: auth !== null,
    staleTime: Infinity,
    gcTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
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
