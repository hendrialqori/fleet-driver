// Status koneksi gabungan (SPEC C.6): `navigator.onLine` + event `online`/`offline`,
// ditambah sinyal dari klien HTTP — error `network` dari axios dianggap offline
// sementara sampai ada respons dari server atau event `online`.

type Listener = () => void

const listeners = new Set<Listener>()
let failedRequest = false

// Selama dianggap offline karena request gagal (sementara `navigator.onLine`
// tetap true, mis. sinyal lemah), cek ulang berkala lewat request ringan agar
// status tidak macet di "Offline" walau sinyal sudah kembali.
const PROBE_INTERVAL_MS = 10_000
let probe: (() => void) | null = null
let probeTimer: ReturnType<typeof setTimeout> | undefined

function scheduleProbe() {
  clearTimeout(probeTimer)
  if (!failedRequest || !probe) return
  probeTimer = setTimeout(() => {
    if (!failedRequest) return
    if (typeof navigator === "undefined" || navigator.onLine) probe?.()
    scheduleProbe()
  }, PROBE_INTERVAL_MS)
}

/** Didaftarkan halaman (bukan service worker): request ringan untuk cek koneksi. */
export function setConnectivityProbe(fn: (() => void) | null) {
  probe = fn
  scheduleProbe()
}

function emit() {
  for (const listener of listeners) listener()
}

function handleBrowserChange() {
  failedRequest = false
  clearTimeout(probeTimer)
  emit()
}

export function isOnline(): boolean {
  if (typeof navigator === "undefined") return true
  return navigator.onLine && !failedRequest
}

export function subscribeNetworkStatus(listener: Listener): () => void {
  if (listeners.size === 0) {
    addEventListener("online", handleBrowserChange)
    addEventListener("offline", handleBrowserChange)
  }
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0) {
      removeEventListener("online", handleBrowserChange)
      removeEventListener("offline", handleBrowserChange)
    }
  }
}

/** Dipanggil klien HTTP saat request gagal tanpa respons. */
export function reportNetworkFailure() {
  if (failedRequest) return
  failedRequest = true
  scheduleProbe()
  emit()
}

/** Dipanggil klien HTTP saat server merespons (status apa pun). */
export function reportNetworkSuccess() {
  if (!failedRequest) return
  failedRequest = false
  clearTimeout(probeTimer)
  emit()
}
