import { saveBlob } from "./saveBlob"

export type ShareOrSaveResult = "shared" | "saved" | "cancelled"

function isAbort(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError"
}

/**
 * HP/tablet (Android, iOS). Desktop (Windows/macOS/ChromeOS) juga punya Web
 * Share dengan file, tapi di sana pengguna mengharapkan unduhan langsung,
 * bukan dialog share sistem.
 */
function isMobileDevice(): boolean {
  const uaData = (
    navigator as Navigator & { userAgentData?: { mobile?: boolean } }
  ).userAgentData
  if (uaData?.mobile) return true
  if (/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) return true
  // iPadOS melapor sebagai Mac; bedakan lewat layar sentuh.
  return /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1
}

/**
 * HP: bagikan lewat menu share (simpan ke file / kirim ke WhatsApp) bila
 * didukung. Desktop, atau share tidak didukung: unduh langsung lewat
 * `<a download>`. Dibatalkan pengguna (`AbortError`) → "cancelled", tanpa
 * error. Share ditolak karena aktivasi pengguna kedaluwarsa (unduhan lama)
 * → unduh biasa.
 */
export async function shareOrSaveFile(
  blob: Blob,
  fileName: string,
  type: string
): Promise<ShareOrSaveResult> {
  const file = new File([blob], fileName, { type })
  if (
    isMobileDevice() &&
    typeof navigator.share === "function" &&
    navigator.canShare?.({ files: [file] })
  ) {
    try {
      await navigator.share({ files: [file], title: fileName })
      return "shared"
    } catch (error) {
      if (isAbort(error)) return "cancelled"
      // NotAllowedError dll.: unduh biasa.
    }
  }
  saveBlob(file, fileName)
  return "saved"
}
