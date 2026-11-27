import { cn } from "cn"
import { useState } from "react"

import type { Driver } from "@/shared/types/api"
import { toMediaUrl } from "@/shared/utils/mediaUrl"

interface DriverAvatarProps {
  driver: Driver | null
  className?: string
}

/** Foto driver, atau inisial bila tidak ada / gagal dimuat. */
export function DriverAvatar({ driver, className }: DriverAvatarProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const initial = driver?.fullname.trim().charAt(0).toUpperCase() || "?"
  const photo = toMediaUrl(driver?.photo_url)

  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center overflow-hidden rounded-full font-semibold",
        className
      )}
      aria-hidden
    >
      {photo && failedUrl !== photo ? (
        <img
          src={photo}
          alt=""
          className="size-full object-cover"
          onError={() => setFailedUrl(photo)}
        />
      ) : (
        initial
      )}
    </span>
  )
}
