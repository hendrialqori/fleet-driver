// Background Sync (Chromium): service worker dibangunkan saat koneksi kembali,
// walaupun aplikasi sudah ditutup, lalu mengirim antrean upload (src/sw.ts).
// Browser lain (iOS Safari) tidak mendukung: antrean dikirim saat app dibuka.

export const UPLOAD_SYNC_TAG = "upload-queue"

/** Pesan dari service worker ke halaman setelah antrean dikirim di latar. */
export const QUEUE_SYNCED_MESSAGE = "upload-queue-synced"

interface SyncManagerLike {
  register: (tag: string) => Promise<void>
}

/** Minta sync berikutnya. Aman dipanggil berkali-kali (tag sama digabung). */
export function requestBackgroundSync(): void {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) {
    return
  }
  // `getRegistration()` (bukan `ready`) agar tidak menggantung di dev tanpa SW.
  void navigator.serviceWorker
    .getRegistration()
    .then((registration) => {
      const sync = (registration as { sync?: SyncManagerLike } | undefined)
        ?.sync
      return sync?.register(UPLOAD_SYNC_TAG)
    })
    .catch(() => {
      // Tidak didukung / ditolak: antrean tetap dikirim saat app dibuka.
    })
}
