import {
  compressImage,
  UnsupportedImageError,
} from "@/shared/utils/compressImage"

// Foto pengajuan diperkecil di HP sebelum dikirim (hemat kuota): sisi
// terpanjang 1600 px, JPEG 0.8 (createImageBitmap + imageOrientation
// 'from-image'). Server tetap mengompres ulang ke WebP.

/** `smaller`: percobaan kedua setelah 413 (lebih kecil lagi). */
export function preparePhoto(file: Blob, name: string, smaller = false) {
  return compressImage(
    file,
    smaller ? { name, maxSide: 1280, quality: 0.6 } : { name }
  )
}

export function preparePhotoError(error: unknown): string {
  return error instanceof UnsupportedImageError
    ? error.message
    : "Foto gagal diproses. Coba ambil ulang."
}
