import type { DriverNotification } from "@/shared/types/api"
import {
  dayKeyDaysAgoWIB,
  dayKeyWIB,
  todayKeyWIB,
} from "@/shared/utils/datetime"

import type { NotificationGroup, NotificationsData } from "./types"

type Bucket = "today" | "yesterday" | "week" | "older"

const LABEL: Record<Bucket, string> = {
  today: "Hari ini",
  yesterday: "Kemarin",
  week: "Minggu ini",
  older: "Lebih lama",
}

function bucketOf(createdAt: string): Bucket {
  const key = dayKeyWIB(createdAt)
  if (key === todayKeyWIB()) return "today"
  if (key === dayKeyDaysAgoWIB(1)) return "yesterday"
  return key >= dayKeyDaysAgoWIB(6) ? "week" : "older"
}

/** Kelompok Hari ini / Kemarin / Minggu ini / Lebih lama (urutan server). */
export function groupNotifications(
  items: readonly DriverNotification[]
): NotificationGroup[] {
  const groups = new Map<Bucket, DriverNotification[]>()
  for (const item of items) {
    const bucket = bucketOf(item.created_at)
    groups.set(bucket, [...(groups.get(bucket) ?? []), item])
  }
  return (["today", "yesterday", "week", "older"] as const)
    .filter((b) => groups.has(b))
    .map((b) => ({ label: LABEL[b], items: groups.get(b) ?? [] }))
}

/** Ubah notifikasi di semua halaman cache (untuk optimistic update). */
export function mapNotifications(
  data: NotificationsData | undefined,
  update: (n: DriverNotification) => DriverNotification
): NotificationsData | undefined {
  if (!data) return data
  return {
    ...data,
    pages: data.pages.map((page) => ({
      ...page,
      data: page.data.map(update),
    })),
  }
}
