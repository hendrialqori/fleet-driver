import { BellIcon, CheckCheckIcon } from "lucide-react"
import { useMemo } from "react"
import { useNavigate } from "react-router"

import { PageHeader } from "@/components/PageHeader"

import { useNotifications } from "../hooks/useNotifications"
import { groupNotifications } from "../utils"
import { NotificationItem } from "./NotificationItem"

/** Notifikasi (`/notifikasi`). Sementara data dummy (slicing UI). */
export function NotificationPage() {
  const navigate = useNavigate()
  const { items, unreadCount, markRead, markAllRead } = useNotifications()
  const groups = useMemo(() => groupNotifications(items), [items])

  return (
    <>
      <PageHeader
        title="Notifikasi"
        action={
          unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllRead}
              className="flex h-11 shrink-0 items-center gap-2 rounded-xl border border-white/60 px-3.5 text-base font-semibold active:bg-white/15"
            >
              <CheckCheckIcon className="size-5" aria-hidden />
              Tandai dibaca
            </button>
          )
        }
      />

      <div className="flex flex-1 flex-col px-4 pt-5 pb-6">
        {groups.length === 0 ? (
          <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
            <span className="flex size-14 items-center justify-center rounded-full bg-red-50 text-primary">
              <BellIcon className="size-7" aria-hidden />
            </span>
            <p className="text-base text-zinc-700">Belum ada notifikasi.</p>
          </div>
        ) : (
          groups.map((group) => (
            <section
              key={group.label}
              aria-label={group.label}
              className="pb-5"
            >
              <h2 className="px-1 pb-2 text-sm font-semibold tracking-wider text-zinc-600 uppercase">
                {group.label}
              </h2>
              <ul className="divide-y divide-zinc-200 overflow-hidden rounded-2xl border border-zinc-200 bg-white">
                {group.items.map((n) => (
                  <li key={n.id}>
                    <NotificationItem
                      notification={n}
                      onOpen={() => {
                        markRead(n.id)
                        if (n.to) void navigate(n.to)
                      }}
                    />
                  </li>
                ))}
              </ul>
            </section>
          ))
        )}
      </div>
    </>
  )
}
