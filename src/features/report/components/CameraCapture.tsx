import { CameraOffIcon, XIcon } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import Webcam from "react-webcam"

// Kamera di dalam app (getUserMedia lewat react-webcam): tidak berpindah ke
// aplikasi kamera HP, jadi halaman tidak ditutup Android saat memori kecil,
// dan frame ±2 MP jauh lebih ringan dikompres daripada foto 12–50 MP.

const VIDEO_CONSTRAINTS: MediaTrackConstraints = {
  facingMode: { ideal: "environment" },
  width: { ideal: 1920 },
  height: { ideal: 1080 },
}

function errorMessage(error: string | DOMException): string {
  if (error instanceof DOMException && error.name === "NotAllowedError") {
    return "Izin kamera ditolak."
  }
  return "Kamera tidak bisa dibuka."
}

/** Ambil satu frame video sebagai JPEG (ukuran asli video). */
function grabFrame(video: HTMLVideoElement): Promise<File | null> {
  const { videoWidth: width, videoHeight: height } = video
  if (!width || !height) return Promise.resolve(null)
  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext("2d")
  if (!ctx) return Promise.resolve(null)
  ctx.drawImage(video, 0, 0, width, height)
  return new Promise((resolve) => {
    canvas.toBlob(
      (blob) => {
        canvas.width = 0
        canvas.height = 0
        resolve(
          blob
            ? new File([blob], "camera.jpg", {
                type: "image/jpeg",
                lastModified: Date.now(),
              })
            : null
        )
      },
      "image/jpeg",
      0.92
    )
  })
}

interface CameraCaptureProps {
  /** Label kotak foto, mis. "Odometer awal". */
  title: string
  onCapture: (file: File) => void
  onClose: () => void
  /**
   * Kamera di halaman gagal: buka kamera bawaan HP. Dipanggil langsung di
   * handler klik (memicu `<input>.click()`).
   */
  onFallback: () => void
}

/** Layar kamera penuh. Dipasang hanya saat dibuka; stream dihentikan saat unmount. */
export function CameraCapture({
  title,
  onCapture,
  onClose,
  onFallback,
}: CameraCaptureProps) {
  const webcamRef = useRef<Webcam>(null)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [shooting, setShooting] = useState(false)

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [onClose])

  async function handleShoot() {
    const video = webcamRef.current?.video
    if (!video || shooting) return
    setShooting(true)
    const file = await grabFrame(video)
    setShooting(false)
    if (file) onCapture(file)
    else setError("Foto gagal diambil.")
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Kamera: ${title}`}
      className="fixed inset-0 z-[60] flex flex-col bg-black text-white"
    >
      <div className="flex items-center justify-between gap-3 px-4 pt-[calc(env(safe-area-inset-top)+12px)] pb-3">
        <p className="truncate text-lg font-semibold">{title}</p>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup kamera"
          autoFocus
          className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white/15 active:bg-white/25"
        >
          <XIcon className="size-6" aria-hidden />
        </button>
      </div>

      <div className="relative min-h-0 flex-1 overflow-hidden">
        {error ? (
          <div className="flex h-full flex-col items-center justify-center gap-4 px-8 text-center">
            <CameraOffIcon className="size-10 text-white/70" aria-hidden />
            <p className="text-base">{error}</p>
            <button
              type="button"
              onClick={onFallback}
              className="h-[50px] w-full max-w-xs rounded-xl bg-primary text-base font-semibold active:bg-primary/90"
            >
              Pakai kamera HP
            </button>
          </div>
        ) : (
          <Webcam
            ref={webcamRef}
            audio={false}
            mirrored={false}
            videoConstraints={VIDEO_CONSTRAINTS}
            onUserMedia={() => setReady(true)}
            onUserMediaError={(e) => setError(errorMessage(e))}
            className="absolute inset-0 size-full object-cover"
          />
        )}
      </div>

      {!error && (
        <div className="flex justify-center pt-5 pb-[calc(env(safe-area-inset-bottom)+24px)]">
          <button
            type="button"
            onClick={handleShoot}
            disabled={!ready || shooting}
            aria-label="Ambil foto"
            className="size-[76px] rounded-full border-4 border-white bg-white/90 ring-4 ring-black transition-transform active:scale-95 disabled:opacity-40"
          />
        </div>
      )}
    </div>
  )
}
