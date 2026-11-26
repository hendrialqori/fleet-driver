import { useRef, type ChangeEvent, type ReactNode } from "react"

import type { PhotoSource } from "../types"

/**
 * Dua `<input type="file">` tersembunyi: kamera (`capture`) dan galeri.
 * `openCamera`/`openGallery` WAJIB dipanggil langsung di handler klik
 * (bukan setelah `await`) agar tidak diblokir browser.
 */
export function usePhotoPicker(
  onPicked: (file: File, source: PhotoSource) => void
): { openCamera: () => void; openGallery: () => void; inputs: ReactNode } {
  const cameraRef = useRef<HTMLInputElement>(null)
  const galleryRef = useRef<HTMLInputElement>(null)

  const handleChange =
    (source: PhotoSource) => (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0]
      // Reset agar file yang sama bisa dipilih lagi.
      event.target.value = ""
      if (file) onPicked(file, source)
    }

  const inputs = (
    <>
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        data-photo-input="camera"
        onChange={handleChange("camera")}
      />
      <input
        ref={galleryRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        data-photo-input="gallery"
        onChange={handleChange("gallery")}
      />
    </>
  )

  return {
    openCamera: () => cameraRef.current?.click(),
    openGallery: () => galleryRef.current?.click(),
    inputs,
  }
}
