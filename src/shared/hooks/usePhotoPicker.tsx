import { useRef, type ChangeEvent, type ReactNode } from "react"

import type { PhotoSource } from "@/shared/types/photo"

/**
 * Dua `<input type="file">` tersembunyi: kamera (`capture`) dan galeri.
 * `openCamera`/`openGallery` WAJIB dipanggil langsung di handler klik
 * (bukan setelah `await`) agar tidak diblokir browser. `multiple`: galeri
 * boleh memilih beberapa foto sekaligus; `onPicked` menerima semua file
 * pilihan (minimal satu).
 */
export function usePhotoPicker(
  onPicked: (files: File[], source: PhotoSource) => void,
  options: { multiple?: boolean } = {}
): { openCamera: () => void; openGallery: () => void; inputs: ReactNode } {
  const cameraRef = useRef<HTMLInputElement>(null)
  const galleryRef = useRef<HTMLInputElement>(null)

  const handleChange =
    (source: PhotoSource) => (event: ChangeEvent<HTMLInputElement>) => {
      const files = [...(event.target.files ?? [])]
      // Reset agar file yang sama bisa dipilih lagi.
      event.target.value = ""
      if (files.length > 0) onPicked(files, source)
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
        multiple={options.multiple}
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
