import type { ServicePhotoType } from "@/shared/types/api"

/** Status satu kotak foto di grid pengajuan. */
export type PhotoTileStatus =
  "ready" | "processing" | "queued" | "uploading" | "failed" | "deleting"

export interface PhotoTile {
  key: string
  /** Thumbnail (URL server lewat `toMediaUrl`, atau object URL lokal). */
  src: string | null
  /** Foto ukuran penuh untuk viewer (hanya kotak `ready`). */
  fullSrc: string | null
  status: PhotoTileStatus
  /** 0–100 saat `uploading`. */
  progress?: number
  /** Pesan saat `failed`. */
  error?: string
}

export const PHOTO_TYPE_LABEL: Record<ServicePhotoType, string> = {
  documentation: "Foto dokumentasi",
  proof: "Bukti service",
}
