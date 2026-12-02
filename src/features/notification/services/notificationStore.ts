import type { AppNotification } from "../types"
import { createDummyNotifications } from "./dummyNotifications"

// Store notifikasi untuk useSyncExternalStore (pola sama dengan antrean/draf).
// Sementara hanya di memori dengan data dummy; status dibaca hilang saat
// app dimuat ulang.

const listeners = new Set<() => void>()
let items: readonly AppNotification[] = createDummyNotifications()

function emit() {
  for (const listener of listeners) listener()
}

export function getNotifications(): readonly AppNotification[] {
  return items
}

export function subscribeNotifications(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function markNotificationRead(id: string) {
  if (!items.some((n) => n.id === id && !n.read)) return
  items = items.map((n) => (n.id === id ? { ...n, read: true } : n))
  emit()
}

export function markAllNotificationsRead() {
  if (!items.some((n) => !n.read)) return
  items = items.map((n) => (n.read ? n : { ...n, read: true }))
  emit()
}
