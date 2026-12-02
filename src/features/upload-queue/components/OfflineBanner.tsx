import { AlertCircleIcon, CloudOffIcon, Loader2Icon } from "lucide-react"

import { useOnlineStatus } from "@/shared/hooks/useOnlineStatus"

interface OfflineBannerProps {
  /** Item menunggu/sedang dikirim. */
  pendingCount: number
  /** Item gagal / kedaluwarsa (butuh tindakan). */
  problemCount: number
  onOpen: () => void
}

/** Banner di kartu kendaraan saat antrean berisi item (SPEC C.6). */
export function OfflineBanner({
  pendingCount,
  problemCount,
  onOpen,
}: OfflineBannerProps) {
  const online = useOnlineStatus()
  if (pendingCount === 0 && problemCount === 0) return null

  if (pendingCount > 0) {
    return (
      <button
        type="button"
        onClick={onOpen}
        className="flex min-h-11 w-full items-center gap-3 border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-left text-base text-amber-950 active:bg-amber-100"
      >
        {online ? (
          <Loader2Icon
            className="size-5 shrink-0 animate-spin text-amber-800"
            aria-hidden
          />
        ) : (
          <CloudOffIcon
            className="size-5 shrink-0 text-amber-800"
            aria-hidden
          />
        )}
        <span>
          {online ? "Mengirim " : ""}
          <strong className="font-semibold">{pendingCount} foto</strong>
          {online ? "…" : " menunggu sinyal"}
        </span>
      </button>
    )
  }

  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex min-h-11 w-full items-center gap-3 border-b border-red-200 bg-red-50 px-4 py-2.5 text-left text-base text-red-900 active:bg-red-100"
    >
      <AlertCircleIcon className="size-5 shrink-0" aria-hidden />
      <span>
        <strong className="font-semibold">{problemCount} foto</strong> gagal
        dikirim
      </span>
    </button>
  )
}
