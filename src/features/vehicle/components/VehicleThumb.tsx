import { cn } from "cn"
import { TruckIcon } from "lucide-react"
import { useState } from "react"

import { toMediaUrl } from "@/shared/utils/mediaUrl"

interface VehicleThumbProps {
  photoUrl: string | null | undefined
  className?: string
}

/** Foto kendaraan, atau ikon truk bila tidak ada / gagal dimuat. */
export function VehicleThumb({
  photoUrl: rawUrl,
  className,
}: VehicleThumbProps) {
  const photoUrl = toMediaUrl(rawUrl)
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const showPhoto = !!photoUrl && failedUrl !== photoUrl

  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center overflow-hidden rounded-xl",
        showPhoto ? "bg-zinc-700" : "bg-red-50 text-primary",
        className
      )}
      aria-hidden
    >
      {showPhoto ? (
        <img
          src={photoUrl}
          alt=""
          loading="lazy"
          // Dekode di luar main thread: tidak memotong animasi drawer.
          decoding="async"
          className="size-full object-cover"
          onError={() => setFailedUrl(photoUrl)}
        />
      ) : (
        <TruckIcon className="size-1/2" />
      )}
    </span>
  )
}
