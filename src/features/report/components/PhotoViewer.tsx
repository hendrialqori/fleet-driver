import { XIcon } from "lucide-react"
import { useEffect, useRef } from "react"

import { toMediaUrl } from "@/shared/utils/mediaUrl"

interface PhotoViewerProps {
  /** URL foto; `null` = tertutup. */
  url: string | null
  title: string
  onClose: () => void
}

/** Pratinjau foto layar penuh (`<dialog>` asli: fokus & tombol Esc). */
export function PhotoViewer({ url, title, onClose }: PhotoViewerProps) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (url && !dialog.open) dialog.showModal()
    if (!url && dialog.open) dialog.close()
  }, [url])

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onClose={onClose}
      className="m-0 h-dvh max-h-none w-screen max-w-none bg-black p-0 backdrop:bg-black"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between px-4 pt-[calc(env(safe-area-inset-top)+8px)] pb-2 text-white">
          <p className="text-lg font-semibold">{title}</p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="flex size-11 items-center justify-center rounded-full active:bg-white/10"
          >
            <XIcon className="size-6" />
          </button>
        </div>
        <div className="flex min-h-0 flex-1 items-center justify-center pb-[env(safe-area-inset-bottom)]">
          {url && (
            <img
              src={toMediaUrl(url)}
              alt={title}
              className="max-h-full max-w-full object-contain"
            />
          )}
        </div>
      </div>
    </dialog>
  )
}
