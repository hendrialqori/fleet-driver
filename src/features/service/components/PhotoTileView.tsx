import { cn } from "cn"
import { ImageIcon, Loader2Icon, RotateCwIcon, XIcon } from "lucide-react"
import { memo } from "react"

import type { PhotoTile } from "../photoTiles"

/**
 * Satu kotak foto: thumbnail (ketuk → layar penuh), status upload, ✕ hapus,
 * dan "Ulangi" bila gagal. `memo`: progres upload satu foto tidak me-render
 * kotak lain (callback dari induk stabil berkat React Compiler).
 */
export const PhotoTileView = memo(function PhotoTileView({
  tile,
  label,
  editable,
  onOpen,
  onRemove,
  onRetry,
}: {
  tile: PhotoTile
  /** Mis. "Foto dokumentasi 2" (nama aksesibel). */
  label: string
  editable: boolean
  onOpen: (key: string) => void
  onRemove: (key: string) => void
  onRetry: (key: string) => void
}) {
  const { status } = tile
  const ready = status === "ready"
  const busy =
    status === "processing" ||
    status === "queued" ||
    status === "uploading" ||
    status === "deleting"
  const canRemove = editable && (ready || status === "failed")

  return (
    <li className="relative aspect-square">
      <button
        type="button"
        onClick={() => onOpen(tile.key)}
        disabled={!ready || !tile.src}
        aria-label={`Lihat ${label}`}
        className="flex size-full items-center justify-center overflow-hidden rounded-2xl bg-zinc-800 disabled:cursor-default"
      >
        {tile.src ? (
          <img
            src={tile.src}
            alt=""
            loading="lazy"
            decoding="async"
            className={cn("size-full object-cover", !ready && "opacity-50")}
          />
        ) : (
          <ImageIcon className="size-7 text-zinc-500" aria-hidden />
        )}
      </button>

      {busy && (
        <div
          className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-1 rounded-2xl bg-black/45 text-sm font-semibold text-white"
          role="status"
        >
          <Loader2Icon className="size-6 animate-spin" aria-hidden />
          {status === "uploading"
            ? `${tile.progress ?? 0}%`
            : status === "queued"
              ? "Menunggu"
              : status === "deleting"
                ? "Menghapus"
                : "Memproses"}
          <span className="sr-only">{label}</span>
          {status === "uploading" && (
            <span
              className="absolute inset-x-2 bottom-2 h-1 overflow-hidden rounded-full bg-white/30"
              aria-hidden
            >
              <span
                className="block h-full rounded-full bg-white transition-[width]"
                style={{ width: `${tile.progress ?? 0}%` }}
              />
            </span>
          )}
        </div>
      )}

      {status === "failed" && (
        <button
          type="button"
          onClick={() => onRetry(tile.key)}
          aria-label={`Ulangi upload ${label}${tile.error ? `: ${tile.error}` : ""}`}
          className="absolute inset-0 flex flex-col items-center justify-center gap-1 rounded-2xl bg-red-950/70 text-sm font-semibold text-white active:bg-red-950/80"
        >
          <RotateCwIcon className="size-6" aria-hidden />
          Ulangi
          <span className="text-xs font-normal text-red-100">Gagal</span>
        </button>
      )}

      {canRemove && (
        <button
          type="button"
          onClick={() => onRemove(tile.key)}
          aria-label={`Hapus ${label}`}
          className="absolute -top-1.5 -right-1.5 flex size-11 items-center justify-center"
        >
          <span className="flex size-8 items-center justify-center rounded-full bg-zinc-950 text-white ring-2 ring-white">
            <XIcon className="size-4" strokeWidth={3} aria-hidden />
          </span>
        </button>
      )}
    </li>
  )
})
