import type { PhotoField } from "@/shared/types/api"
import { PHOTO_LABELS } from "@/shared/types/photo"

/** Foto server atau antrean: truthy = kotak terisi. */
export type PhotoPresence = Record<PhotoField, unknown>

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
