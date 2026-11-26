import { AlertCircleIcon, CloudOffIcon } from "lucide-react"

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
  if (pendingCount === 0 && problemCount === 0) return null

  if (pendingCount > 0) {
    return (
      <button
        type="button"
        onClick={onOpen}
        className="flex w-full items-start gap-3 border-b border-amber-200 bg-amber-50 px-4 py-3 text-left text-base text-amber-950 active:bg-amber-100"
      >
        <CloudOffIcon
          className="mt-0.5 size-5 shrink-0 text-amber-800"
          aria-hidden
        />
        <span>
          <strong className="font-semibold">{pendingCount} foto</strong>{" "}
          tersimpan di HP, dikirim otomatis saat ada sinyal.
        </span>
      </button>
    )
  }

  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex w-full items-start gap-3 border-b border-red-200 bg-red-50 px-4 py-3 text-left text-base text-red-900 active:bg-red-100"
    >
      <AlertCircleIcon className="mt-0.5 size-5 shrink-0" aria-hidden />
      <span>
        <strong className="font-semibold">{problemCount} foto</strong> gagal
        dikirim. Ketuk untuk melihat.
      </span>
    </button>
  )
}
