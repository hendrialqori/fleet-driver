import { cn } from "cn"

import { NOTIFICATION_STYLE } from "../constants"
import type { AppNotification } from "../types"
import { notificationTime } from "../utils"

/** Satu baris notifikasi; diketuk → tandai dibaca (dan buka halaman terkait). */
export function NotificationItem({
  notification: n,
  onOpen,
}: {
  notification: AppNotification
  onOpen: () => void
}) {
  const { icon: Icon, tone } = NOTIFICATION_STYLE[n.kind]
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex w-full items-start gap-4 px-4 py-4 text-left active:bg-zinc-50"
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
          <span className="shrink-0 text-sm text-zinc-600">
            {notificationTime(n.createdAt)}
          </span>
        </span>
        <span className="block pt-0.5 text-base text-zinc-700">{n.body}</span>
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
}
