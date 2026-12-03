import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import { useAuth } from "@/features/auth"
import { isApiError } from "@/shared/lib/api"
import { queryKeys } from "@/shared/lib/queryKeys"

import {
  markAllNotificationsRead,
  markNotificationRead,
} from "../services/notificationApi"
import type { NotificationsData } from "../types"
import { mapNotifications } from "../utils"

/**
 * Tandai dibaca (satu / semua), optimistic: daftar & badge diubah dulu,
 * lalu badge dimuat ulang dari server. Gagal → daftar & badge dimuat ulang.
 */
export function useNotificationActions() {
  const driverId = useAuth()?.driver.id ?? 0
  const queryClient = useQueryClient()
  const listKey = queryKeys.notifications(driverId)
  const unreadKey = queryKeys.notificationsUnread(driverId)

  async function applyOptimistic(
    isTarget: (id: string) => boolean,
    unread: (current: number) => number
  ) {
    await Promise.all([
      queryClient.cancelQueries({ queryKey: listKey }),
      queryClient.cancelQueries({ queryKey: unreadKey }),
    ])
    queryClient.setQueryData<NotificationsData>(listKey, (data) =>
      mapNotifications(data, (n) =>
        !n.read && isTarget(n.id) ? { ...n, read: true } : n
      )
    )
    queryClient.setQueryData<number>(unreadKey, (current) =>
      Math.max(0, unread(current ?? 0))
    )
  }

  const refreshAll = () => {
    void queryClient.invalidateQueries({ queryKey: listKey })
    void queryClient.invalidateQueries({ queryKey: unreadKey })
  }

  const markRead = useMutation({
    mutationFn: markNotificationRead,
    onMutate: (id: string) =>
      applyOptimistic(
        (target) => target === id,
        (n) => n - 1
      ),
    // 404 (bukan milik driver ini / sudah dihapus) dan error lain: samakan
    // dengan server tanpa mengganggu driver yang sedang membuka detail.
    onError: refreshAll,
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: unreadKey }),
  })

  const markAllRead = useMutation({
    mutationFn: markAllNotificationsRead,
    onMutate: () =>
      applyOptimistic(
        () => true,
        () => 0
      ),
    onError: (error) => {
      toast.error(
        isApiError(error) && error.kind !== "unauthorized"
          ? error.message
          : "Gagal menandai notifikasi. Coba lagi."
      )
      refreshAll()
    },
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: unreadKey }),
  })

  return { markRead, markAllRead }
}
