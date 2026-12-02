import { useMemo, useSyncExternalStore } from "react"

import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  subscribeNotifications,
} from "../services/notificationStore"

export function useNotifications() {
  const items = useSyncExternalStore(
    subscribeNotifications,
    getNotifications,
    getNotifications
  )
  const unreadCount = useMemo(
    () => items.filter((n) => !n.read).length,
    [items]
  )
  return {
    items,
    unreadCount,
    markRead: markNotificationRead,
    markAllRead: markAllNotificationsRead,
  }
}
