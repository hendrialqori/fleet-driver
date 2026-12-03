import {
  deletePushSubscription,
  savePushSubscription,
} from "./notificationApi"

// Langganan Web Push di HP ini. Izin hanya diminta dari tombol yang ditekan
// driver (enablePush); langganan dikirim ulang ke server setiap app dibuka
// (endpoint bisa berubah) dan dihapus dari server sebelum logout.

export type PushStatus = "unsupported" | "denied" | "off" | "on"

/** `ios-not-installed`: iPhone/iPad belum "Tambahkan ke Layar Utama". */
export type PushUnsupportedReason = "ios-not-installed" | "browser"

const LOGOUT_TIMEOUT_MS = 5_000

function isIos(): boolean {
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    // iPadOS mengaku Mac.
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  )
}

function isStandalone(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as { standalone?: boolean }).standalone === true
  )
}

/** Alasan push tidak bisa dipakai di browser ini, atau `null` bila bisa. */
export function pushUnsupportedReason(): PushUnsupportedReason | null {
  if (isIos() && !isStandalone()) return "ios-not-installed"
  const supported =
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  return supported ? null : "browser"
}

async function getRegistration(): Promise<ServiceWorkerRegistration | null> {
  // `getRegistration()` (bukan `ready`): tidak menggantung di dev tanpa SW.
  return (await navigator.serviceWorker.getRegistration()) ?? null
}

async function getSubscription(): Promise<PushSubscription | null> {
  const registration = await getRegistration()
  return (await registration?.pushManager.getSubscription()) ?? null
}

export async function readPushStatus(): Promise<PushStatus> {
  if (pushUnsupportedReason() !== null) return "unsupported"
  if (Notification.permission === "denied") return "denied"
  if (Notification.permission !== "granted") return "off"
  return (await getSubscription()) ? "on" : "off"
}

export function urlBase64ToUint8Array(base64: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4)
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"))
  const bytes = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i)
  return bytes
}

function sameKey(current: ArrayBuffer | null, key: Uint8Array): boolean {
  if (!current || current.byteLength !== key.length) return false
  const bytes = new Uint8Array(current)
  return bytes.every((b, i) => b === key[i])
}

/**
 * Aktifkan push. Panggil langsung dari handler klik: izin diminta sebelum
 * `await` apa pun (iOS mensyaratkan gestur pengguna).
 */
export async function enablePush(publicKey: string): Promise<PushStatus> {
  const permission = await Notification.requestPermission()
  if (permission === "denied") return "denied"
  if (permission !== "granted") return "off"

  const registration = await getRegistration()
  if (!registration) {
    throw new Error("Aplikasi belum siap. Muat ulang lalu coba lagi.")
  }
  const key = urlBase64ToUint8Array(publicKey)
  let subscription = await registration.pushManager.getSubscription()
  // Kunci server berganti: langganan lama tidak bisa dipakai.
  if (
    subscription &&
    !sameKey(subscription.options.applicationServerKey, key)
  ) {
    await subscription.unsubscribe()
    subscription = null
  }
  subscription ??= await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: key,
  })
  try {
    await savePushSubscription(subscription.toJSON())
  } catch (error) {
    // Server tidak tahu langganan ini: jangan tampil "aktif".
    await subscription.unsubscribe().catch(() => false)
    throw error
  }
  return "on"
}

/** Matikan push: hapus di server dulu, lalu berhenti berlangganan di HP. */
export async function disablePush(): Promise<void> {
  const subscription = await getSubscription()
  if (!subscription) return
  await deletePushSubscription(subscription.endpoint)
  await subscription.unsubscribe()
}

/**
 * Sebelum logout (token masih ada): hapus langganan HP ini di server agar
 * driver berikutnya di HP ini tidak menerima push driver lama. Gagal atau
 * lambat (offline) tidak menahan logout; langganan lokal tetap dihentikan.
 */
export async function disablePushBeforeLogout(): Promise<void> {
  if (pushUnsupportedReason() !== null) return
  try {
    const subscription = await getSubscription()
    if (!subscription) return
    await Promise.race([
      deletePushSubscription(subscription.endpoint).catch(() => undefined),
      new Promise((resolve) => setTimeout(resolve, LOGOUT_TIMEOUT_MS)),
    ])
    await subscription.unsubscribe()
  } catch {
    // Lanjutkan logout.
  }
}

let resyncedDriverId: number | null = null

/**
 * App dibuka dalam keadaan login + izin sudah `granted`: kirim ulang
 * langganan yang ada (sekali per driver per app dibuka).
 */
export async function resyncPush(driverId: number): Promise<void> {
  if (resyncedDriverId === driverId) return
  if (pushUnsupportedReason() !== null) return
  if (Notification.permission !== "granted") return
  resyncedDriverId = driverId
  try {
    // `ready`: saat app baru dibuka SW mungkin belum selesai terdaftar.
    const registration = await navigator.serviceWorker.ready
    const subscription = await registration.pushManager.getSubscription()
    if (subscription) await savePushSubscription(subscription.toJSON())
  } catch {
    // Dicoba lagi saat app dibuka berikutnya.
    resyncedDriverId = null
  }
}
