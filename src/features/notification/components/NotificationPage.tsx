import { BellIcon, CheckCheckIcon, Loader2Icon } from "lucide-react"
import { useMemo } from "react"
import { useNavigate } from "react-router"

import { PageHeader } from "@/components/PageHeader"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { isApiError } from "@/shared/lib/api"
import { notificationTargetPath } from "@/shared/lib/pushMessages"
import type { DriverNotification } from "@/shared/types/api"

import { useNotificationActions } from "../hooks/useNotificationActions"
import { useNotifications } from "../hooks/useNotifications"
import { useUnreadNotificationCount } from "../hooks/useUnreadNotificationCount"
import { groupNotifications } from "../utils"
import { NotificationItem } from "./NotificationItem"

/** Notifikasi (`/notifikasi`, SPEC C.12). */
export function NotificationPage() {
  const navigate = useNavigate()
  const query = useNotifications()
  const unreadCount = useUnreadNotificationCount()
  const { markRead, markAllRead } = useNotificationActions()
  const items = useMemo(
    () => query.data?.pages.flatMap((p) => p.data) ?? [],
    [query.data]
  )
  const groups = useMemo(() => groupNotifications(items), [items])

  // Referensinya stabil berkat React Compiler (selama `mutate` & `navigate`
  // tetap) → NotificationItem (memo) tidak di-render ulang semuanya.
  const markReadMutate = markRead.mutate
  function open(n: DriverNotification) {
    if (!n.read) markReadMutate(n.id)
    if (n.service_request_id !== null) {
      void navigate(notificationTargetPath(n.service_request_id))
    }
  }

  return (
    <>
      <PageHeader
        title="Notifikasi"
        action={
          unreadCount > 0 && (
            <button
              type="button"
              onClick={() => markAllRead.mutate()}
              disabled={markAllRead.isPending}
              className="flex h-11 shrink-0 items-center gap-2 rounded-xl border border-white/60 px-3.5 text-base font-semibold active:bg-white/15 disabled:opacity-70"
            >
              <CheckCheckIcon className="size-5" aria-hidden />
              Tandai dibaca
            </button>
          )
        }
      />

      <div className="flex flex-1 flex-col px-4 pt-5 pb-6">
        {query.isPending ? (
          <div
            className="divide-y divide-zinc-200 overflow-hidden rounded-2xl border border-zinc-200 bg-white"
            aria-busy
            aria-label="Memuat notifikasi"
          >
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex gap-4 px-4 py-4">
                <Skeleton className="size-10 shrink-0 rounded-xl" />
                <div className="flex flex-1 flex-col gap-2">
                  <Skeleton className="h-5 w-3/4" />
                  <Skeleton className="h-4 w-full" />
                </div>
              </div>
            ))}
          </div>
        ) : query.isError && items.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-zinc-200 bg-white p-5 text-center">
            <p className="text-base text-zinc-700">
              {isApiError(query.error) && query.error.kind !== "unauthorized"
                ? query.error.message
                : "Notifikasi belum bisa dimuat."}
            </p>
            <Button
              variant="outline"
              className="h-11 rounded-xl px-4"
              onClick={() => void query.refetch()}
            >
              Coba lagi
            </Button>
          </div>
        ) : groups.length === 0 ? (
          <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
            <span className="flex size-14 items-center justify-center rounded-full bg-red-50 text-primary">
              <BellIcon className="size-7" aria-hidden />
            </span>
            <p className="text-base text-zinc-700">Belum ada notifikasi</p>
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
                    <NotificationItem notification={n} onOpen={open} />
                  </li>
                ))}
              </ul>
            </section>
          ))
        )}

        {query.hasNextPage && (
          <Button
            variant="outline"
            className="h-11 rounded-xl text-base"
            disabled={query.isFetchingNextPage}
            onClick={() => void query.fetchNextPage()}
          >
            {query.isFetchingNextPage && (
              <Loader2Icon className="size-5 animate-spin" aria-hidden />
            )}
            Muat lagi
          </Button>
        )}
      </div>
    </>
  )
}
