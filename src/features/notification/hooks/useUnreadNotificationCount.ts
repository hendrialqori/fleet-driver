import { useQuery } from "@tanstack/react-query"
import { useEffect } from "react"

import { useAuth } from "@/features/auth"
import { queryKeys } from "@/shared/lib/queryKeys"

import { UNREAD_POLL_MS } from "../constants"
import { fetchUnreadCount } from "../services/notificationApi"

type BadgingNavigator = Navigator & {
  setAppBadge?: (count?: number) => Promise<void>
  clearAppBadge?: () => Promise<void>
}

/**
 * Badge angka di tab Notifikasi (`GET /notifications/unread-count`).
 * Dimuat saat app dibuka, saat kembali `visible` (refetchOnWindowFocus
 * TanStack memakai visibilitychange), tiap 30 detik selama app terlihat
 * (interval berhenti saat tersembunyi), dan setelah push diterima / tandai
 * dibaca (invalidate). Ikut mengisi badge ikon app bila didukung.
 */
export function useUnreadNotificationCount(): number {
  const driverId = useAuth()?.driver.id ?? 0
  const query = useQuery({
    queryKey: queryKeys.notificationsUnread(driverId),
    queryFn: fetchUnreadCount,
    enabled: driverId > 0,
    refetchInterval: UNREAD_POLL_MS,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: "always",
  })
  const count = query.data ?? 0

  useEffect(() => {
    if (query.data === undefined) return
    const nav = navigator as BadgingNavigator
    const result =
      count > 0 ? nav.setAppBadge?.(count) : nav.clearAppBadge?.()
    void result?.catch(() => {
      // Tidak diizinkan / tidak didukung: abaikan.
    })
  }, [count, query.data])

  return count
}
