import { useNotifications } from "./useNotifications"

/** Badge angka di tab Notifikasi. */
export function useUnreadNotificationCount(): number {
  return useNotifications().unreadCount
}
