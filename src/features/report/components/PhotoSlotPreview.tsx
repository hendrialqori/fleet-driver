import { ImageIcon } from "lucide-react"
import { useState } from "react"

import type { PhotoFieldMeta } from "../constants"

/** Foto di kotak; ikon cadangan bila URL kosong atau gagal dimuat (mis. offline). */
export function PhotoSlotPreview({
  url,
  icon: Icon,
}: {
  url: string | null
  icon: PhotoFieldMeta["icon"]
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  if (url && failedUrl !== url) {
    return (
      <img
        src={url}
        alt=""
        className="absolute inset-0 size-full object-cover"
        onError={() => setFailedUrl(url)}
      />
    )
  }
  return (
    <span className="absolute inset-x-0 top-0 bottom-14 flex items-center justify-center text-zinc-500">
      {url ? (
        <ImageIcon className="size-10" aria-hidden />
      ) : (
        <Icon className="size-10" aria-hidden />
      )}
    </span>
  )
}
