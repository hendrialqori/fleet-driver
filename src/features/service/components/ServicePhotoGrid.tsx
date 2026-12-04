import { cn } from "cn"
import { ImagePlusIcon } from "lucide-react"
import { useState } from "react"

import { Skeleton } from "@/components/ui/skeleton"

import type { PhotoTile } from "../photoTiles"
import { PhotoTileView } from "./PhotoTileView"
import { ServicePhotoViewer } from "./ServicePhotoViewer"

const NOOP = () => {}

interface ServicePhotoGridProps {
  tiles: readonly PhotoTile[]
  /** Mis. "Foto dokumentasi" (nama aksesibel kotak & judul viewer). */
  label: string
  editable?: boolean
  /** Tampilkan kotak "Tambah" (disembunyikan saat sudah maksimal). */
  canAdd?: boolean
  onAdd?: () => void
  onRemove?: (key: string) => void
  onRetry?: (key: string) => void
  /** Kotak placeholder saat detail (berisi foto) masih dimuat. */
  skeletonCount?: number
}

/**
 * Grid thumbnail foto pengajuan (3 kolom saat bisa diubah, 4 kolom hanya
 * baca). Ketuk foto → viewer layar penuh yang bisa digeser.
 */
export function ServicePhotoGrid({
  tiles,
  label,
  editable = false,
  canAdd = false,
  onAdd,
  onRemove = NOOP,
  onRetry = NOOP,
  skeletonCount = 0,
}: ServicePhotoGridProps) {
  const [viewerKey, setViewerKey] = useState<string | null>(null)
  const viewable = tiles.filter(
    (t): t is PhotoTile & { fullSrc: string } =>
      t.status === "ready" && t.fullSrc !== null
  )
  const viewerIndex = viewable.findIndex((t) => t.key === viewerKey)

  return (
    <>
      <ul
        aria-label={label}
        className={cn("grid gap-3", editable ? "grid-cols-3" : "grid-cols-4")}
      >
        {tiles.map((tile, i) => (
          <PhotoTileView
            key={tile.key}
            tile={tile}
            label={`${label} ${i + 1}`}
            editable={editable}
            onOpen={setViewerKey}
            onRemove={onRemove}
            onRetry={onRetry}
          />
        ))}
        {Array.from({ length: skeletonCount }, (_, i) => (
          <li key={`skeleton-${i}`} className="aspect-square">
            <Skeleton className="size-full rounded-2xl" />
          </li>
        ))}
        {editable && canAdd && onAdd && (
          <li className="aspect-square">
            <button
              type="button"
              onClick={onAdd}
              className="flex size-full flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-zinc-300 text-base font-semibold text-primary active:bg-red-50"
            >
              <ImagePlusIcon className="size-7" strokeWidth={1.5} aria-hidden />
              Tambah
            </button>
          </li>
        )}
      </ul>

      {viewerIndex >= 0 && (
        <ServicePhotoViewer
          urls={viewable.map((t) => t.fullSrc)}
          initialIndex={viewerIndex}
          title={label}
          onClose={() => setViewerKey(null)}
        />
      )}
    </>
  )
}
