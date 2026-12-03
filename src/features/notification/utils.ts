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

const BUCKET_ORDER = ["today", "yesterday", "week", "older"] as const

/** Kelompok Hari ini / Kemarin / Minggu ini / Lebih lama (urutan server). */
export function groupNotifications(
  items: readonly DriverNotification[]
): NotificationGroup[] {
  // Batas hari dihitung sekali (bukan per item); item ditambahkan di tempat
  // (bukan menyalin array tiap item → O(n), bukan O(n²)).
  const today = todayKeyWIB()
  const yesterday = dayKeyDaysAgoWIB(1)
  const weekStart = dayKeyDaysAgoWIB(6)
  const groups: Record<Bucket, DriverNotification[]> = {
    today: [],
    yesterday: [],
    week: [],
    older: [],
  }
  for (const item of items) {
    const key = dayKeyWIB(item.created_at)
    const bucket: Bucket =
      key === today
        ? "today"
        : key === yesterday
          ? "yesterday"
          : key >= weekStart
            ? "week"
            : "older"
    groups[bucket].push(item)
  }
  return BUCKET_ORDER.filter((b) => groups[b].length > 0).map((b) => ({
    label: LABEL[b],
    items: groups[b],
  }))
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
