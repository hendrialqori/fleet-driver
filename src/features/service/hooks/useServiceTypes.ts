import { useQuery } from "@tanstack/react-query"

import { queryKeys } from "@/shared/lib/queryKeys"

import { fetchServiceTypes } from "../services/serviceApi"

/** Pilihan checkbox jenis service dari server (urutan = urutan tampil). */
export function useServiceTypes() {
  return useQuery({
    queryKey: queryKeys.serviceTypes,
    queryFn: fetchServiceTypes,
    // Jarang berubah: cukup sekali per sesi app.
    staleTime: Infinity,
    gcTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  })
}
