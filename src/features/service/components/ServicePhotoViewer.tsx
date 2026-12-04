import { ChevronLeftIcon, ChevronRightIcon, XIcon } from "lucide-react"
import { useEffect, useRef, useState } from "react"

interface ServicePhotoViewerProps {
  urls: readonly string[]
  initialIndex: number
  title: string
  onClose: () => void
}

/**
 * Foto layar penuh yang bisa digeser (CSS scroll-snap, tanpa library).
 * `<dialog>` asli: fokus & tombol Esc. Dipasang hanya saat dibuka.
 */
export function ServicePhotoViewer({
  urls,
  initialIndex,
  title,
  onClose,
}: ServicePhotoViewerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const scrollerRef = useRef<HTMLDivElement>(null)
  const [current, setCurrent] = useState(initialIndex)
  // Posisi awal hanya dipakai saat dibuka; geser berikutnya dari pengguna.
  const startIndex = useRef(initialIndex)

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
    const scroller = scrollerRef.current
    if (scroller) {
      scroller.scrollTo({ left: startIndex.current * scroller.clientWidth })
    }
  }, [])

  function handleScroll() {
    const scroller = scrollerRef.current
    if (!scroller || scroller.clientWidth === 0) return
    const index = Math.round(scroller.scrollLeft / scroller.clientWidth)
    if (index !== current) setCurrent(index)
  }

  function go(delta: number) {
    const scroller = scrollerRef.current
    if (!scroller) return
    scroller.scrollBy({
      left: delta * scroller.clientWidth,
      behavior: "smooth",
    })
  }

  const many = urls.length > 1

  return (
    <dialog
      ref={dialogRef}
      aria-label={title}
      onClose={onClose}
      className="m-0 h-dvh max-h-none w-screen max-w-none bg-black p-0 backdrop:bg-black"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between gap-3 px-4 pt-[calc(env(safe-area-inset-top)+8px)] pb-2 text-white">
          <p className="min-w-0 truncate text-lg font-semibold">
            {title}
            {many && (
              <span className="font-normal text-white/70">
                {" "}
                · {current + 1}/{urls.length}
              </span>
            )}
          </p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="flex size-11 shrink-0 items-center justify-center rounded-full active:bg-white/10"
          >
            <XIcon className="size-6" aria-hidden />
          </button>
        </div>

        <div className="relative min-h-0 flex-1 pb-[env(safe-area-inset-bottom)]">
          <div
            ref={scrollerRef}
            onScroll={handleScroll}
            className="flex size-full snap-x snap-mandatory [scrollbar-width:none] overflow-x-auto overscroll-x-contain"
          >
            {urls.map((url, i) => (
              <div
                key={url}
                className="flex size-full shrink-0 snap-center items-center justify-center"
              >
                <img
                  src={url}
                  alt={`${title} ${i + 1}`}
                  loading={Math.abs(i - initialIndex) <= 1 ? "eager" : "lazy"}
                  decoding="async"
                  className="max-h-full max-w-full object-contain"
                />
              </div>
            ))}
          </div>

          {many && current > 0 && (
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label="Foto sebelumnya"
              className="absolute top-1/2 left-2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white active:bg-black/70"
            >
              <ChevronLeftIcon className="size-6" aria-hidden />
            </button>
          )}
          {many && current < urls.length - 1 && (
            <button
              type="button"
              onClick={() => go(1)}
              aria-label="Foto berikutnya"
              className="absolute top-1/2 right-2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white active:bg-black/70"
            >
              <ChevronRightIcon className="size-6" aria-hidden />
            </button>
          )}
        </div>
      </div>
    </dialog>
  )
}
