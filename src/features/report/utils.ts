import type { PhotoField } from "@/shared/types/api"
import { PHOTO_LABELS } from "@/shared/types/photo"

/** Foto server atau antrean: truthy = kotak terisi. */
export type PhotoPresence = Record<PhotoField, unknown>

export function missingPhotos(photos: PhotoPresence): PhotoField[] {
  const missing: PhotoField[] = []
  if (!photos.odometer_start) missing.push("odometer_start")
  if (!photos.odometer_end) missing.push("odometer_end")
  if (photos.fuel_receipt && !photos.fuel_from_zero)
    missing.push("fuel_from_zero")
  if (photos.fuel_from_zero && !photos.fuel_receipt)
    missing.push("fuel_receipt")
  return missing
}

export const isComplete = (photos: PhotoPresence): boolean =>
  missingPhotos(photos).length === 0

/** Jumlah kotak terisi (server + antrean). */
export function countFilled(photos: PhotoPresence): number {
  return Object.values(photos).filter(Boolean).length
}

/** Pesan toast bila hanya salah satu foto BBM terisi, selain itu `null`. */
export function fuelPairWarning(photos: PhotoPresence): string | null {
  if (photos.fuel_receipt && !photos.fuel_from_zero) {
    return `Foto BBM harus berpasangan: tambahkan ${PHOTO_LABELS.fuel_from_zero}.`
  }
  if (photos.fuel_from_zero && !photos.fuel_receipt) {
    return `Foto BBM harus berpasangan: tambahkan ${PHOTO_LABELS.fuel_receipt}.`
  }
  return null
}

/** Browser mendukung kamera di halaman (HTTPS / localhost + getUserMedia). */
export function supportsInAppCamera(): boolean {
  return (
    typeof navigator !== "undefined" &&
    typeof navigator.mediaDevices?.getUserMedia === "function" &&
    window.isSecureContext
  )
}

/** Nama file unduhan, mis. `KB8082CG_2026-11-27_odometer-awal.jpg`. */
export function photoFileName(
  label: string,
  plate: string | null,
  dayKey: string
): string {
  const slug = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
  const parts = [plate?.replace(/\s+/g, "").toUpperCase(), dayKey, slug(label)]
  return `${parts.filter(Boolean).join("_")}.jpg`
}
