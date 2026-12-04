import { lazy, Suspense, useState } from "react"

import { usePhotoPicker } from "@/shared/hooks/usePhotoPicker"
import { supportsInAppCamera } from "@/shared/utils/camera"

import { PhotoSourceSheet } from "../components/PhotoSourceSheet"

// Kamera di dalam app (+ react-webcam) dimuat terpisah, sama seperti Laporan:
// dimuat lebih awal begitu pilihan sumber foto dibuka.
const loadCamera = () => import("@/components/CameraCapture")
const CameraCapture = lazy(() =>
  loadCamera().then((m) => ({ default: m.CameraCapture }))
)

/**
 * Alur "Tambah" foto pengajuan: drawer Kamera/Galeri → kamera di dalam app
 * (cadangan kamera HP) atau galeri (boleh beberapa foto). `elements` harus
 * dirender; `open` dipanggil dari klik kotak "Tambah".
 */
export function usePhotoSource(
  title: string,
  onFiles: (files: File[]) => void
) {
  const [sheetOpen, setSheetOpen] = useState(false)
  const [cameraOpen, setCameraOpen] = useState(false)
  const picker = usePhotoPicker((files) => onFiles(files), { multiple: true })

  function open() {
    if (supportsInAppCamera()) void loadCamera()
    setSheetOpen(true)
  }

  // Dipanggil langsung di handler klik: `.click()` tidak boleh setelah await.
  function handleCamera() {
    if (supportsInAppCamera()) setCameraOpen(true)
    else picker.openCamera()
    setSheetOpen(false)
  }

  function handleGallery() {
    picker.openGallery()
    setSheetOpen(false)
  }

  // Kamera di dalam app gagal (izin ditolak dll.): kamera bawaan HP.
  function handleCameraFallback() {
    setCameraOpen(false)
    picker.openCamera()
  }

  const elements = (
    <>
      {picker.inputs}
      <PhotoSourceSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        title={title}
        onCamera={handleCamera}
        onGallery={handleGallery}
      />
      {cameraOpen && (
        <Suspense
          fallback={<div className="fixed inset-0 z-60 bg-black" aria-hidden />}
        >
          <CameraCapture
            title={title}
            onCapture={(file) => {
              setCameraOpen(false)
              onFiles([file])
            }}
            onClose={() => setCameraOpen(false)}
            onFallback={handleCameraFallback}
          />
        </Suspense>
      )}
    </>
  )

  return { open, elements }
}
