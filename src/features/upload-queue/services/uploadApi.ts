import { api } from "@/shared/lib/api"
import type { PhotoField, TodayLogResponse } from "@/shared/types/api"

export interface PhotoUpload {
  field: PhotoField
  blob: Blob
  /** ISO +07:00 — dikirim sebagai `fuel_receipt_uploaded_at` untuk Nota BBM. */
  takenAt: string
  /** Hanya untuk upload pertama hari ini (log masih `null`). */
  plateNumber?: string | null
}

/**
 * `POST /activity-logs/today` untuk satu foto (multipart). Content-Type tidak
 * diset manual: browser mengisi boundary.
 */
export async function postPhoto(
  upload: PhotoUpload,
  onProgress?: (percent: number) => void,
  signal?: AbortSignal
): Promise<TodayLogResponse> {
  const form = new FormData()
  if (upload.plateNumber) form.append("plate_number", upload.plateNumber)
  form.append(upload.field, upload.blob, `${upload.field}.jpg`)
  if (upload.field === "fuel_receipt") {
    form.append("fuel_receipt_uploaded_at", upload.takenAt)
  }
  const res = await api.post<TodayLogResponse>("/activity-logs/today", form, {
    signal,
    onUploadProgress: (event) => {
      if (onProgress && event.total) {
        onProgress(Math.min(100, (event.loaded / event.total) * 100))
      }
    },
  })
  return res.data
}
