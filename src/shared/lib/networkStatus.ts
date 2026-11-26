// Status koneksi gabungan (SPEC C.6): `navigator.onLine` + event `online`/`offline`,
// ditambah sinyal dari klien HTTP — error `network` dari axios dianggap offline
// sementara sampai ada respons dari server atau event `online`.

type Listener = () => void

const listeners = new Set<Listener>()
let failedRequest = false

function emit() {
  for (const listener of listeners) listener()
}

function handleBrowserChange() {
  failedRequest = false
  emit()
}

export function isOnline(): boolean {
  if (typeof navigator === "undefined") return true
  return navigator.onLine && !failedRequest
}

export function subscribeNetworkStatus(listener: Listener): () => void {
  if (listeners.size === 0) {
    window.addEventListener("online", handleBrowserChange)
    window.addEventListener("offline", handleBrowserChange)
  }
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0) {
      window.removeEventListener("online", handleBrowserChange)
      window.removeEventListener("offline", handleBrowserChange)
    }
  }
}

/** Dipanggil klien HTTP saat request gagal tanpa respons. */
export function reportNetworkFailure() {
  if (failedRequest) return
  failedRequest = true
  emit()
}

/** Dipanggil klien HTTP saat server merespons (status apa pun). */
export function reportNetworkSuccess() {
  if (!failedRequest) return
  failedRequest = false
  emit()
}
