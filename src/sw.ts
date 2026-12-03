/// <reference lib="webworker" />
import { CacheableResponsePlugin } from "workbox-cacheable-response"
import { clientsClaim } from "workbox-core"
import { ExpirationPlugin } from "workbox-expiration"
import {
  cleanupOutdatedCaches,
  createHandlerBoundToURL,
  precacheAndRoute,
} from "workbox-precaching"
import { NavigationRoute, registerRoute } from "workbox-routing"
import { CacheFirst } from "workbox-strategies"

import { runBackgroundUpload } from "@/features/upload-queue/background"
import {
  QUEUE_SYNCED_MESSAGE,
  UPLOAD_SYNC_TAG,
} from "@/shared/lib/backgroundSync"
import {
  NAVIGATE_MESSAGE,
  notificationTargetPath,
  parsePushPayload,
  PUSH_RECEIVED_MESSAGE,
  type PushPayload,
} from "@/shared/lib/pushMessages"

// Service worker (vite-plugin-pwa, strategi injectManifest).
// - App shell di-precache; navigasi → /index.html (kecuali /api, /storage).
// - Foto /storage/* CacheFirst. Data API (/api/driver/*) TIDAK di-cache di sini:
//   per driver, ditangani shared/lib/offlineCache.ts.
// - Background Sync `upload-queue`: kirim antrean walau app sudah ditutup.
// - Web Push: tampilkan notifikasi; diketuk → buka detail pengajuan.
// - Web Push: tampilkan notifikasi, ketuk → buka detail pengajuan.

declare const self: ServiceWorkerGlobalScope & {
  __WB_MANIFEST: Array<string | { url: string; revision: string | null }>
}

interface SyncEvent extends ExtendableEvent {
  readonly tag: string
  readonly lastChance: boolean
}

precacheAndRoute(self.__WB_MANIFEST)
cleanupOutdatedCaches()

registerRoute(
  new NavigationRoute(createHandlerBoundToURL("/index.html"), {
    denylist: [/^\/api\//, /^\/storage\//],
  })
)

registerRoute(
  ({ url }) =>
    url.pathname.startsWith("/storage/") && !url.pathname.startsWith("/api/"),
  new CacheFirst({
    cacheName: "fleet-photos",
    plugins: [
      new ExpirationPlugin({ maxEntries: 60, maxAgeSeconds: 7 * 24 * 60 * 60 }),
      new CacheableResponsePlugin({ statuses: [0, 200] }),
    ],
  })
)

// Instal pertama: langsung kontrol halaman agar foto ikut ter-cache.
// Update tetap menunggu driver menekan "Muat ulang" (SKIP_WAITING dari halaman).
clientsClaim()

self.addEventListener("message", (event) => {
  const data: unknown = event.data
  if (
    typeof data === "object" &&
    data !== null &&
    (data as { type?: unknown }).type === "SKIP_WAITING"
  ) {
    void self.skipWaiting()
  }
})

async function syncUploads(lastChance: boolean): Promise<void> {
  // Log ringkas untuk debug: terlihat di chrome://serviceworker-internals
  // (HP) dan DevTools → Application → Service workers.
  console.info(
    `[sync] mulai ${new Date().toISOString()} lastChance=${lastChance}`
  )
  // App sedang tampil di layar: halaman yang mengirim (ada progres dan
  // pemicu sendiri). Bila SW ikut mengirim, keduanya berebut lock dan
  // kegagalan request SW memberi jeda backoff yang membuat halaman ikut
  // menunggu ("Menunggu sinyal" padahal online). Saat app ke latar, halaman
  // mendaftarkan sync lagi sehingga SW mengambil alih.
  const windows = await self.clients.matchAll({ type: "window" })
  if (windows.some((client) => client.visibilityState === "visible")) {
    console.info("[sync] dilewati: app terbuka, halaman yang mengirim")
    return
  }
  let result
  try {
    result = await runBackgroundUpload()
  } catch (error) {
    console.error("[sync] error", error)
    throw error
  }
  console.info(`[sync] selesai: ${result}`)
  // Beri tahu halaman yang terbuka agar memuat ulang log hari ini.
  const clients = await self.clients.matchAll({ type: "window" })
  for (const client of clients)
    client.postMessage({ type: QUEUE_SYNCED_MESSAGE })
  // Gagal karena jaringan/server: lempar error agar browser menjadwal ulang.
  if (result === "retry") throw new Error("Antrean belum terkirim")
}

self.addEventListener("sync", (event) => {
  const sync = event as SyncEvent
  if (sync.tag === UPLOAD_SYNC_TAG) sync.waitUntil(syncUploads(sync.lastChance))
})

// ---------------------------------------------------------------------------
// Web Push: notifikasi service (pengajuan masuk / disetujui) dan push uji.

const NOTIFICATION_ICON = "/icons/pwa-192x192.png"

function readPushData(data: PushMessageData | null): unknown {
  if (!data) return null
  try {
    return data.json()
  } catch {
    return { body: data.text() }
  }
}

async function handlePush(payload: PushPayload): Promise<void> {
  // Suara/getar mengikuti pengaturan sistem (tanpa suara khusus).
  await self.registration.showNotification(payload.title, {
    body: payload.body,
    tag: payload.tag,
    icon: NOTIFICATION_ICON,
    data: payload,
  })
  // Tab yang terbuka memperbarui badge & daftar Notifikasi.
  const windows = await self.clients.matchAll({
    type: "window",
    includeUncontrolled: true,
  })
  for (const client of windows) {
    client.postMessage({ type: PUSH_RECEIVED_MESSAGE, payload })
  }
}

self.addEventListener("push", (event) => {
  event.waitUntil(handlePush(parsePushPayload(readPushData(event.data))))
})

/** Fokuskan tab yang sudah ada lalu arahkan lewat router; tanpa tab → buka baru. */
async function openApp(path: string): Promise<void> {
  const windows = await self.clients.matchAll({
    type: "window",
    includeUncontrolled: true,
  })
  const client =
    windows.find((c) => c.focused) ??
    windows.find((c) => c.visibilityState === "visible") ??
    windows[0]
  if (!client) {
    await self.clients.openWindow(path)
    return
  }
  try {
    await client.focus()
  } catch {
    // Fokus bisa ditolak browser; pesan tetap dikirim.
  }
  client.postMessage({ type: NAVIGATE_MESSAGE, path })
}

self.addEventListener("notificationclick", (event) => {
  event.notification.close()
  const payload = parsePushPayload(event.notification.data)
  event.waitUntil(openApp(notificationTargetPath(payload.service_request_id)))
})
