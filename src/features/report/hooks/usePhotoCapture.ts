import { useCallback, useState } from "react"
import { toast } from "sonner"

import type { PhotoField } from "@/shared/types/api"
import {
  compressImage,
  UNSUPPORTED_IMAGE_MESSAGE,
  UnsupportedImageError,
} from "@/shared/utils/compressImage"
import { isTodayWIB, nowIsoWIB, toIsoWIB } from "@/shared/utils/datetime"

import type { PhotoSource } from "../types"
import type { NewDraft } from "./useDrafts"

export const NOT_TODAY_MESSAGE =
  "Foto ini bukan dari hari ini. Pastikan foto yang benar."

/** Waktu foto (SPEC C.4): kamera = sekarang; galeri = lastModified bila hari ini. */
export function resolveTakenAt(file: File, source: PhotoSource) {
  if (source === "gallery") {
    const modified = file.lastModified
    if (modified && modified <= Date.now() && isTodayWIB(modified)) {
      return { takenAt: toIsoWIB(modified), notToday: false }
    }
    return { takenAt: nowIsoWIB(), notToday: true }
  }
  return { takenAt: nowIsoWIB(), notToday: false }
}

/**
 * Validasi → kompres → jadi draf. Mengembalikan handler untuk usePhotoPicker
 * dan field yang sedang diproses.
 */
export function usePhotoCapture(
  saveDraft: (field: PhotoField, draft: NewDraft) => Promise<void>
) {
  const [processing, setProcessing] = useState<PhotoField | null>(null)

  const capture = useCallback(
    async (field: PhotoField, file: File, source: PhotoSource) => {
      if (file.type && !file.type.startsWith("image/")) {
        toast.error(UNSUPPORTED_IMAGE_MESSAGE)
        return
      }
      const { takenAt, notToday } = resolveTakenAt(file, source)
      setProcessing(field)
      try {
        const blob = await compressImage(file, { name: `${field}.jpg` })
        await saveDraft(field, { blob, source, takenAt })
        if (notToday) toast.warning(NOT_TODAY_MESSAGE)
      } catch (error) {
        toast.error(
          error instanceof UnsupportedImageError
            ? error.message
            : "Foto gagal diproses. Coba ambil ulang."
        )
      } finally {
        setProcessing(null)
      }
    },
    [saveDraft]
  )

  return { capture, processing }
}
