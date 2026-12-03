import type { InfiniteData } from "@tanstack/react-query"

import type {
  DriverNotification,
  NotificationsResponse,
} from "@/shared/types/api"

/** Cache `useInfiniteQuery` daftar notifikasi. */
export type NotificationsData = InfiniteData<NotificationsResponse, number>

export interface NotificationGroup {
  label: string
  items: DriverNotification[]
}
