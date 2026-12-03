import type { ReactNode } from "react"
import { ClockIcon, Loader2Icon, RotateCwIcon, Trash2Icon } from "lucide-react"

import { PHOTO_LABELS } from "@/shared/types/photo"

import { useUploadProgress } from "../hooks/useUploadProgress"
import type { QueueItem } from "../types"

const sizeFormat = new Intl.NumberFormat("id-ID", {
  maximumFractionDigits: 1,
  minimumFractionDigits: 1,
})

/** "1,2 MB" atau "450 KB" untuk foto kecil. */
export const formatSize = (bytes: number) =>
  bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${sizeFormat.format(bytes / (1024 * 1024))} MB`

interface UploadQueueItemRowProps {
  item: QueueItem
  thumbUrl: string | undefined
  onRetry: () => void
  onRemove: () => void
}

export function UploadQueueItemRow({
  item,
  thumbUrl,
  onRetry,
  onRemove,
}: UploadQueueItemRowProps) {
  const progress = useUploadProgress(
    item.status === "uploading" ? item.id : undefined
  )
  const label = PHOTO_LABELS[item.field]
  const retryingAfterError =
    item.status === "pending" && item.attempts > 0 && item.lastError

  let detail = (
    <p className="text-sm text-zinc-600">{formatSize(item.blob.size)}</p>
  )
  let action: ReactNode

  if (item.status === "uploading") {
    action = (
      <span className="inline-flex h-9 items-center gap-1.5 rounded-full bg-zinc-100 px-3 text-sm font-medium text-zinc-800">
        <Loader2Icon className="size-4 animate-spin" aria-hidden />
        Mengirim {progress ?? 0}%
      </span>
    )
  } else if (item.status === "failed" || retryingAfterError) {
    detail = (
      <p className="text-sm leading-snug text-red-700">
        {item.status === "failed"
          ? item.lastError
          : `Gagal ${item.attempts}× · ${item.lastError}`}
      </p>
    )
    action = (
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-3 text-base font-semibold text-zinc-900 active:bg-zinc-50"
      >
        <RotateCwIcon className="size-4" aria-hidden />
        Ulangi
      </button>
    )
  } else if (item.status === "expired") {
    detail = (
      <p className="text-sm leading-snug text-red-700">{item.lastError}</p>
    )
    action = (
      <button
        type="button"
        onClick={onRemove}
        className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-3 text-base font-semibold text-zinc-900 active:bg-zinc-50"
      >
        <Trash2Icon className="size-4" aria-hidden />
        Hapus
      </button>
    )
  } else {
    action = (
      <span className="inline-flex h-9 items-center gap-1.5 rounded-full bg-amber-100 px-3 text-sm font-medium text-amber-900">
        <ClockIcon className="size-4" aria-hidden />
        Menunggu
      </span>
    )
  }

  return (
    <li className="flex items-center gap-3.5 px-3.5 py-3">
      <span className="size-11 shrink-0 overflow-hidden rounded-lg bg-zinc-800">
        {thumbUrl && (
          <img src={thumbUrl} alt="" className="size-full object-cover" />
        )}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-base font-semibold text-zinc-900">{label}</p>
        {detail}
      </div>
      {action}
    </li>
  )
}
