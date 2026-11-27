// Kompres foto sebelum disimpan/dikirim (SPEC C.4): sisi terpanjang 1600px,
// JPEG 0.8; bila masih > 4,5 MB kualitas diturunkan bertahap sampai 0.5.

export const UNSUPPORTED_IMAGE_MESSAGE =
  "Format foto tidak didukung. Pakai JPG, PNG, atau WEBP."

export class UnsupportedImageError extends Error {
  constructor(cause?: unknown) {
    super(UNSUPPORTED_IMAGE_MESSAGE, { cause })
    this.name = "UnsupportedImageError"
  }
}

export interface CompressOptions {
  /** Sisi terpanjang (px). Default 1600. */
  maxSide?: number
  /** Kualitas JPEG awal. Default 0.8. */
  quality?: number
  /** Nama file hasil, mis. `odometer_start.jpg`. Default `photo.jpg`. */
  name?: string
}

const TARGET_MAX_BYTES = 4.5 * 1024 * 1024
const MIN_QUALITY = 0.5
const QUALITY_STEP = 0.1

interface DecodedImage {
  source: CanvasImageSource
  width: number
  height: number
  release: () => void
}

// Foto kamera (2–8 MB, 12–50 MP) didekode langsung dalam ukuran kecil:
// jauh lebih cepat dan hemat memori daripada dekode penuh lalu diperkecil.
// Hanya lebar yang diberikan agar rasio tetap benar apa pun orientasinya.
const RESIZE_HINT_MIN_BYTES = 1.5 * 1024 * 1024

async function decodeWithBitmap(
  file: Blob,
  resizeWidth?: number
): Promise<DecodedImage> {
  const bitmap = await createImageBitmap(file, {
    imageOrientation: "from-image",
    ...(resizeWidth ? { resizeWidth, resizeQuality: "high" as const } : {}),
  })
  return {
    source: bitmap,
    width: bitmap.width,
    height: bitmap.height,
    release: () => bitmap.close(),
  }
}

/** Cadangan untuk browser yang tidak mendukung opsi createImageBitmap. */
async function decodeWithImageElement(file: Blob): Promise<DecodedImage> {
  const url = URL.createObjectURL(file)
  const img = new Image()
  img.decoding = "async"
  img.src = url
  try {
    await img.decode()
  } catch (error) {
    URL.revokeObjectURL(url)
    throw error
  }
  return {
    source: img,
    width: img.naturalWidth,
    height: img.naturalHeight,
    release: () => URL.revokeObjectURL(url),
  }
}

async function decode(file: Blob, maxSide: number): Promise<DecodedImage> {
  const attempts: (() => Promise<DecodedImage>)[] = []
  if (file.size >= RESIZE_HINT_MIN_BYTES) {
    attempts.push(() => decodeWithBitmap(file, maxSide))
  }
  attempts.push(
    () => decodeWithBitmap(file),
    () => decodeWithImageElement(file)
  )
  let lastError: unknown
  for (const attempt of attempts) {
    try {
      return await attempt()
    } catch (error) {
      lastError = error
    }
  }
  throw new UnsupportedImageError(lastError)
}

function canvasToJpeg(
  canvas: HTMLCanvasElement,
  quality: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new Error("Gagal memproses foto.")),
      "image/jpeg",
      quality
    )
  })
}

export async function compressImage(
  file: Blob,
  opts: CompressOptions = {}
): Promise<File> {
  const { maxSide = 1600, quality = 0.8, name = "photo.jpg" } = opts

  if (file.type && !file.type.startsWith("image/")) {
    throw new UnsupportedImageError()
  }

  const image = await decode(file, maxSide)
  const canvas = document.createElement("canvas")
  try {
    if (image.width === 0 || image.height === 0) {
      throw new UnsupportedImageError()
    }
    const scale = Math.min(1, maxSide / Math.max(image.width, image.height))
    canvas.width = Math.max(1, Math.round(image.width * scale))
    canvas.height = Math.max(1, Math.round(image.height * scale))

    const ctx = canvas.getContext("2d")
    if (!ctx) throw new Error("Gagal memproses foto.")
    // Latar putih: area transparan (PNG/WEBP) tidak jadi hitam di JPEG.
    ctx.fillStyle = "#fff"
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.imageSmoothingQuality = "high"
    ctx.drawImage(image.source, 0, 0, canvas.width, canvas.height)

    let q = quality
    let blob = await canvasToJpeg(canvas, q)
    while (blob.size > TARGET_MAX_BYTES && q > MIN_QUALITY) {
      q = Math.max(MIN_QUALITY, Math.round((q - QUALITY_STEP) * 10) / 10)
      blob = await canvasToJpeg(canvas, q)
    }

    return new File([blob], name, {
      type: "image/jpeg",
      lastModified: Date.now(),
    })
  } finally {
    image.release()
    // Lepas memori canvas lebih cepat (penting di HP memori kecil).
    canvas.width = 0
    canvas.height = 0
  }
}
