import { cn } from "cn"
import { memo } from "react"

import type { DriverNotification } from "@/shared/types/api"
import { formatRelativeTime } from "@/shared/utils/datetime"

import { notificationStyle } from "../constants"

/**
 * Satu baris notifikasi; diketuk → tandai dibaca + buka detail pengajuan.
 * `memo`: tandai dibaca / refetch hanya me-render baris yang berubah (cache
 * TanStack mempertahankan objek notifikasi yang sama). `onOpen` harus stabil.
 */
export const NotificationItem = memo(function NotificationItem({
  notification: n,
  onOpen,
}: {
  notification: DriverNotification
  onOpen: (notification: DriverNotification) => void
}) {
  const { icon: Icon, tone } = notificationStyle(n.type)
  return (
    <button
      type="button"
      onClick={() => onOpen(n)}
      className={cn(
        "flex w-full items-start gap-4 px-4 py-4 text-left active:bg-zinc-100",
        !n.read && "bg-red-50/60"
      )}
    >
      <span
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-xl",
          tone
        )}
      >
        <Icon className="size-5" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-3">
          <span className="text-base font-bold text-zinc-900">{n.title}</span>
          <time
            dateTime={n.created_at}
            className="shrink-0 text-sm text-zinc-600"
          >
            {formatRelativeTime(n.created_at)}
          </time>
        </span>
        <span className="block pt-0.5 text-base text-zinc-700">
          {n.description}
        </span>
      </span>
      <span
        className={cn(
          "mt-2 size-2.5 shrink-0 rounded-full",
          n.read ? "bg-transparent" : "bg-primary"
        )}
        aria-hidden
      />
      {!n.read && <span className="sr-only">(belum dibaca)</span>}
    </button>
  )
})
