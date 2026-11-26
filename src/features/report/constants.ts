import { FuelIcon, GaugeIcon, ReceiptIcon, type LucideIcon } from "lucide-react"

import type { PhotoField } from "@/shared/types/api"
import { PHOTO_LABELS } from "@/shared/types/photo"

export interface PhotoFieldMeta {
  field: PhotoField
  label: string
  icon: LucideIcon
  required: boolean
  /** Subjudul di drawer sumber foto. */
  hint: string
}

/** Urutan grid 2×2 sesuai desain. */
export const PHOTO_FIELDS: readonly PhotoFieldMeta[] = [
  {
    field: "odometer_start",
    label: PHOTO_LABELS.odometer_start,
    icon: GaugeIcon,
    required: true,
    hint: "Foto wajib · pastikan angka terbaca jelas",
  },
  {
    field: "odometer_end",
    label: PHOTO_LABELS.odometer_end,
    icon: GaugeIcon,
    required: true,
    hint: "Foto wajib · pastikan angka terbaca jelas",
  },
  {
    field: "fuel_from_zero",
    label: PHOTO_LABELS.fuel_from_zero,
    icon: FuelIcon,
    required: false,
    hint: "Opsional · berpasangan dengan Nota BBM",
  },
  {
    field: "fuel_receipt",
    label: PHOTO_LABELS.fuel_receipt,
    icon: ReceiptIcon,
    required: false,
    hint: "Opsional · berpasangan dengan foto BBM dari 0",
  },
]

export const PHOTO_FIELD_META: Record<PhotoField, PhotoFieldMeta> =
  Object.fromEntries(PHOTO_FIELDS.map((m) => [m.field, m])) as Record<
    PhotoField,
    PhotoFieldMeta
  >
