import { useState } from "react"

import { usePhotoPicker } from "@/shared/hooks/usePhotoPicker"

import { PhotoSourceSheet } from "../components/PhotoSourceSheet"

/**
 * Alur "Tambah" foto pengajuan: drawer Kamera/Galeri → kamera (di dalam app,
 * cadangan kamera HP) atau galeri (boleh beberapa foto). `elements` harus
 * dirender; `open` dipanggil dari klik kotak "Tambah".
 */
export function usePhotoSource(
  title: string,
  onFiles: (files: File[]) => void
) {
  const [sheetOpen, setSheetOpen] = useState(false)
  const picker = usePhotoPicker((files) => onFiles(files), { multiple: true })

  function open() {
    picker.preloadCamera()
    setSheetOpen(true)
  }

  const elements = (
    <>
      {picker.inputs}
      <PhotoSourceSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        title={title}
        // Langsung di handler klik: `.click()` tidak boleh setelah await.
        onCamera={() => {
          picker.openCamera(title)
          setSheetOpen(false)
        }}
        onGallery={() => {
          picker.openGallery()
          setSheetOpen(false)
        }}
      />
    </>
  )

  return { open, elements }
}
