import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query"

import { useAuth } from "@/features/auth"
import { queryKeys } from "@/shared/lib/queryKeys"

import { fetchNotifications } from "../services/notificationApi"

/** Daftar notifikasi (20/halaman, terbaru dulu) dengan "Muat lagi". */
export function useNotifications() {
  const driverId = useAuth()?.driver.id ?? 0
  const queryClient = useQueryClient()
  return useInfiniteQuery({
    queryKey: queryKeys.notifications(driverId),
    queryFn: async ({ pageParam }) => {
      const page = await fetchNotifications(pageParam)
      // Respons membawa jumlah belum dibaca terbaru: samakan badge.
      queryClient.setQueryData(
        queryKeys.notificationsUnread(driverId),
        page.unread_count
      )
      return page
    },
    initialPageParam: 1,
    getNextPageParam: (last) =>
      last.current_page < last.last_page ? last.current_page + 1 : undefined,
    enabled: driverId > 0,
    staleTime: 30_000,
  })
}
