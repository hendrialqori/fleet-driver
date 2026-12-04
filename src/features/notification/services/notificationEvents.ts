import type { InfiniteData } from "@tanstack/react-query"

import { getValidAuth } from "@/features/auth"
import {
  NAVIGATE_MESSAGE,
  parsePushPayload,
  PUSH_RECEIVED_MESSAGE,
  type PushPayload,
} from "@/shared/lib/pushMessages"
import { queryClient } from "@/shared/lib/queryClient"
import { queryKeys } from "@/shared/lib/queryKeys"
import type { NotificationsResponse } from "@/shared/types/api"

// Pesan dari service worker (src/sw.ts): push diterima → badge, daftar, dan
// data pengajuan terkait dimuat ulang; notifikasi diketuk → pindah halaman.

/** Muat ulang halaman pertama daftar saja (halaman berikutnya dibuang). */
async function refreshFirstNotificationsPage(driverId: number) {
  const queryKey = queryKeys.notifications(driverId)
  queryClient.setQueryData<InfiniteData<NotificationsResponse, number>>(
    queryKey,
    (data) =>
      data && {
        pages: data.pages.slice(0, 1),
        pageParams: data.pageParams.slice(0, 1),
      }
  )
  await queryClient.invalidateQueries({ queryKey })
}

function handlePushReceived(payload: PushPayload) {
  const driverId = getValidAuth()?.driver.id
  if (driverId === undefined) return
  void queryClient.invalidateQueries({
    queryKey: queryKeys.notificationsUnread(driverId),
  })
  void refreshFirstNotificationsPage(driverId)
  // Pengajuan baru masuk (supervisor): badge Approval dari `GET /me`.
  if (payload.type === "service_request_submitted") {
    void queryClient.invalidateQueries({ queryKey: queryKeys.me })
  }
  const id = payload.service_request_id
  if (id !== null) {
    void queryClient.invalidateQueries({
      queryKey: queryKeys.serviceRequestLists(driverId),
    })
    void queryClient.invalidateQueries({
      queryKey: queryKeys.serviceRequest(driverId, id),
    })
  }
}

let configured = false

/** Panggil sekali saat start, dengan fungsi navigasi router. */
export function setupNotificationEvents(navigate: (path: string) => void) {
  if (configured || !("serviceWorker" in navigator)) return
  configured = true
  navigator.serviceWorker.addEventListener("message", (event) => {
    const data: unknown = event.data
    if (typeof data !== "object" || data === null) return
    const message = data as {
      type?: unknown
      path?: unknown
      payload?: unknown
    }
    if (
      message.type === NAVIGATE_MESSAGE &&
      typeof message.path === "string" &&
      message.path.startsWith("/")
    ) {
      navigate(message.path)
    } else if (message.type === PUSH_RECEIVED_MESSAGE) {
      handlePushReceived(parsePushPayload(message.payload))
    }
  })
}
