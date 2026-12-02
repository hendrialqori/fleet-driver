import {
  dayKeyDaysAgoWIB,
  dayKeyWIB,
  formatDayMonth,
  formatTime,
  formatWeekdayShort,
  todayKeyWIB,
} from "@/shared/utils/datetime"

import type { AppNotification, NotificationGroup } from "./types"

type Bucket = "today" | "yesterday" | "week" | "older"

const LABEL: Record<Bucket, string> = {
  today: "Hari ini",
  yesterday: "Kemarin",
  week: "Minggu ini",
  older: "Lebih lama",
}

function bucketOf(createdAt: number): Bucket {
  const key = dayKeyWIB(createdAt)
  if (key === todayKeyWIB()) return "today"
  if (key === dayKeyDaysAgoWIB(1)) return "yesterday"
  return key >= dayKeyDaysAgoWIB(6) ? "week" : "older"
}

/** Kelompok Hari ini / Kemarin / Minggu ini / Lebih lama, terbaru dulu. */
export function groupNotifications(
  items: readonly AppNotification[]
): NotificationGroup[] {
  const sorted = [...items].sort((a, b) => b.createdAt - a.createdAt)
  const groups = new Map<Bucket, AppNotification[]>()
  for (const item of sorted) {
    const bucket = bucketOf(item.createdAt)
    groups.set(bucket, [...(groups.get(bucket) ?? []), item])
  }
  return (["today", "yesterday", "week", "older"] as const)
    .filter((b) => groups.has(b))
    .map((b) => ({ label: LABEL[b], items: groups.get(b) ?? [] }))
}

/** Jam untuk hari ini/kemarin, nama hari untuk minggu ini, tanggal bila lebih lama. */
export function notificationTime(createdAt: number): string {
  const bucket = bucketOf(createdAt)
  if (bucket === "today" || bucket === "yesterday") return formatTime(createdAt)
  if (bucket === "week") return formatWeekdayShort(createdAt)
  return formatDayMonth(createdAt)
}
