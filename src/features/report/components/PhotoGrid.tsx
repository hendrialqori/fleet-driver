import { LockIcon } from "lucide-react"

import type { PhotoField } from "@/shared/types/api"

import { PHOTO_FIELD_META } from "../constants"
import type { SlotState } from "../types"
import { PhotoSlot } from "./PhotoSlot"

interface PhotoGridProps {
  slots: SlotState[]
  /** Semua kotak terkunci karena kendaraan belum dipilih. */
  locked: boolean
  onOpen?: (field: PhotoField) => void
  onRetry?: (slot: SlotState) => void
}

export function PhotoGrid({ slots, locked, onOpen, onRetry }: PhotoGridProps) {
  return (
    <section aria-labelledby="photo-grid-title" className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-3 px-1">
        <h2
          id="photo-grid-title"
          className={
            locked
              ? "text-lg font-semibold text-zinc-600"
              : "text-lg font-semibold text-zinc-900"
          }
        >
          Foto hari ini
        </h2>
        {locked ? (
          <p className="flex items-center gap-1.5 text-sm text-zinc-600">
            <LockIcon className="size-4" aria-hidden />
            Terkunci sampai kendaraan dipilih
          </p>
        ) : (
          <p className="text-sm text-zinc-600">Kamera atau galeri</p>
        )}
      </div>
      <div className="grid grid-cols-2 gap-3">
        {slots.map((slot) => (
          <PhotoSlot
            key={slot.field}
            meta={PHOTO_FIELD_META[slot.field]}
            state={slot}
            onOpen={onOpen ? () => onOpen(slot.field) : undefined}
            onRetry={onRetry ? () => onRetry(slot) : undefined}
          />
        ))}
      </div>
    </section>
  )
}
