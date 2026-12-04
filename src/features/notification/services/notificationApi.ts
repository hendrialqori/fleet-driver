import { api } from "@/shared/lib/api"
import type {
  NotificationsResponse,
  PushPublicKeyResponse,
  PushTestResponse,
  UnreadCountResponse,
} from "@/shared/types/api"

// Endpoint notifikasi & Web Push (docs/SPEC.md B.11). Semua lewat instance
// axios (token driver, normalisasi ApiError, 401 → login).

export async function fetchNotifications(
  page: number
): Promise<NotificationsResponse> {
  const res = await api.get<NotificationsResponse>("/notifications", {
    params: { page },
  })
  return res.data
}

export async function fetchUnreadCount(): Promise<number> {
  const res = await api.get<UnreadCountResponse>("/notifications/unread-count")
  return res.data.unread_count
}

export async function markNotificationRead(id: string): Promise<void> {
  await api.post(`/notifications/${encodeURIComponent(id)}/read`)
}

export async function markAllNotificationsRead(): Promise<void> {
  await api.post("/notifications/read-all")
}

export async function fetchPushPublicKey(): Promise<string | null> {
  const res = await api.get<PushPublicKeyResponse>(
    "/push-subscriptions/public-key"
  )
  return res.data.public_key || null
}

/** Body = `subscription.toJSON()` (`{ endpoint, keys: { p256dh, auth } }`). */
export async function savePushSubscription(
  subscription: PushSubscriptionJSON
): Promise<void> {
  await api.post("/push-subscriptions", subscription)
}

export async function deletePushSubscription(endpoint: string): Promise<void> {
  await api.delete("/push-subscriptions", { data: { endpoint } })
}

export async function sendTestPush(): Promise<PushTestResponse> {
  const res = await api.post<PushTestResponse>("/push-subscriptions/test")
  return res.data
}
