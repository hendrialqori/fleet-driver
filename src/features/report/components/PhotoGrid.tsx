import type { PhotoField } from "@/shared/types/api"

import { PHOTO_FIELD_META } from "../constants"
import type { SlotState } from "../types"
import { PhotoSlot } from "./PhotoSlot"

interface PhotoGridProps {
  slots: SlotState[]
  /** Semua kotak terkunci karena kendaraan belum dipilih. */
  locked: boolean
  /** Sebaiknya referensi stabil (useCallback) agar kotak yang tak berubah tidak di-render ulang. */
  onOpen?: (field: PhotoField) => void
  onRetry?: (queueItemId: string) => void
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
        {locked && (
          <p className="text-sm text-zinc-600">Pilih kendaraan dulu</p>
        )}
      </div>
      <div className="grid grid-cols-2 gap-3">
        {slots.map((slot) => (
          <PhotoSlot
            key={slot.field}
            meta={PHOTO_FIELD_META[slot.field]}
            state={slot}
            onOpen={onOpen}
            onRetry={onRetry}
          />
        ))}
      </div>
    </section>
  )
}
