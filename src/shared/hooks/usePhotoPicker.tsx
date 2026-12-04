import {
  lazy,
  Suspense,
  useRef,
  useState,
  type ChangeEvent,
  type ReactNode,
} from "react"

import type { PhotoSource } from "@/shared/types/photo"
import { supportsInAppCamera } from "@/shared/utils/camera"

// Kamera di dalam app (+ react-webcam) dimuat terpisah: baru dibutuhkan saat
// driver memotret. `preloadCamera` memuatnya lebih awal (mis. saat pilihan
// sumber foto dibuka).
const loadCamera = () => import("@/components/CameraCapture")
const CameraCapture = lazy(() =>
  loadCamera().then((m) => ({ default: m.CameraCapture }))
)

/**
 * Ambil foto dari kamera atau galeri. Kamera: kamera di dalam app bila
 * didukung, kamera bawaan HP sebagai cadangan (tidak didukung / izin ditolak).
 * `openCamera`/`openGallery` WAJIB dipanggil langsung di handler klik (bukan
 * setelah `await`) agar `<input>.click()` tidak diblokir browser. `multiple`:
 * galeri boleh memilih beberapa foto. `inputs` harus dirender.
 */
export function usePhotoPicker(
  onPicked: (files: File[], source: PhotoSource) => void,
  options: { multiple?: boolean } = {}
): {
  openCamera: (title: string) => void
  openGallery: () => void
  preloadCamera: () => void
  inputs: ReactNode
} {
  const cameraRef = useRef<HTMLInputElement>(null)
  const galleryRef = useRef<HTMLInputElement>(null)
  // Judul kamera di dalam app yang sedang terbuka.
  const [cameraTitle, setCameraTitle] = useState<string | null>(null)

  const handleChange =
    (source: PhotoSource) => (event: ChangeEvent<HTMLInputElement>) => {
      const files = [...(event.target.files ?? [])]
      // Reset agar file yang sama bisa dipilih lagi.
      event.target.value = ""
      if (files.length > 0) onPicked(files, source)
    }

  function openCamera(title: string) {
    if (supportsInAppCamera()) setCameraTitle(title)
    else cameraRef.current?.click()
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
      {cameraTitle !== null && (
        <Suspense
          fallback={<div className="fixed inset-0 z-60 bg-black" aria-hidden />}
        >
          <CameraCapture
            title={cameraTitle}
            onCapture={(file) => {
              setCameraTitle(null)
              onPicked([file], "camera")
            }}
            onClose={() => setCameraTitle(null)}
            // Izin ditolak dll.: dipanggil dari klik, jadi `.click()` aman.
            onFallback={() => {
              setCameraTitle(null)
              cameraRef.current?.click()
            }}
          />
        </Suspense>
      )}
    </>
  )

  return {
    openCamera,
    openGallery: () => galleryRef.current?.click(),
    preloadCamera: () => {
      if (supportsInAppCamera()) void loadCamera()
    },
    inputs,
  }
}
