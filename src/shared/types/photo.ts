import type { PhotoField } from "./api"

// Dipakai report (draf) dan upload-queue (antrean); di shared agar kedua fitur
// tidak saling impor.

export type PhotoSource = "camera" | "gallery"

export const PHOTO_LABELS: Record<PhotoField, string> = {
  odometer_start: "Odometer awal",
  odometer_end: "Odometer akhir",
  fuel_from_zero: "BBM dari 0",
  fuel_receipt: "Nota BBM",
}

/** Urutan grid 2×2 sesuai desain. */
export const PHOTO_FIELD_ORDER: readonly PhotoField[] = [
  "odometer_start",
  "odometer_end",
  "fuel_from_zero",
  "fuel_receipt",
]
