import { cn } from "cn"
import { CheckIcon, Loader2Icon, PlusIcon, RotateCwIcon } from "lucide-react"
import { memo } from "react"

import { useUploadProgress } from "@/features/upload-queue"
import type { PhotoField } from "@/shared/types/api"
import { formatTime } from "@/shared/utils/datetime"

import type { PhotoFieldMeta } from "../constants"
import type { SlotState } from "../types"
import { PhotoSlotPreview } from "./PhotoSlotPreview"
import { PhotoSlotStatus, queuedText } from "./PhotoSlotStatus"

interface PhotoSlotProps {
  meta: PhotoFieldMeta
  state: SlotState
  onOpen?: (field: PhotoField) => void
  onRetry?: (queueItemId: string) => void
}

function statusText(state: SlotState, progress: number | undefined): string {
  switch (state.status) {
    case "locked":
      return "Terkunci sampai kendaraan dipilih"
    case "empty":
      return "Tambah foto"
    case "processing":
      return "Memproses foto"
    case "draft":
      return "Belum disimpan, ketuk untuk ganti"
    case "queued":
      return queuedText(state.waiting)
    case "uploading":
      return `Mengirim… ${Math.round(progress ?? 0)}%`
    case "failed":
      return state.error ?? "Gagal dikirim"
    case "sent":
      return state.sentAt
        ? `Terkirim · ${formatTime(state.sentAt)}`
        : "Terkirim"
  }
}

const SLOT_BOX = "relative h-[158px] overflow-hidden rounded-2xl"

// `state` dibuat ulang setiap status kotak mana pun berubah; bandingkan isinya
// agar hanya kotak yang benar-benar berubah yang di-render ulang.
function sameSlot(a: SlotState, b: SlotState): boolean {
  return (
    a.field === b.field &&
    a.status === b.status &&
    a.previewUrl === b.previewUrl &&
    a.waiting === b.waiting &&
    a.error === b.error &&
    a.sentAt === b.sentAt &&
    a.queueItemId === b.queueItemId
  )
}

export const PhotoSlot = memo(
  PhotoSlotView,
  (prev, next) =>
    prev.meta === next.meta &&
    prev.onOpen === next.onOpen &&
    prev.onRetry === next.onRetry &&
    sameSlot(prev.state, next.state)
)

function PhotoSlotView({ meta, state, onOpen, onRetry }: PhotoSlotProps) {
  const { status, field, queueItemId } = state
  // Hanya kotak yang sedang mengirim berlangganan progres (naik tiap 1%).
  const progress = useUploadProgress(
    status === "uploading" ? queueItemId : undefined
  )
  const Icon = meta.icon
  const label = `${meta.label}: ${statusText(state, progress)}`
  const open = onOpen ? () => onOpen(field) : undefined
  const retry = onRetry && queueItemId ? () => onRetry(queueItemId) : undefined

  if (status === "locked") {
    return (
      <div
        role="img"
        aria-label={label}
        className={cn(
          SLOT_BOX,
          "flex flex-col items-center justify-center gap-3 border-2 border-dashed border-zinc-200 bg-zinc-50 text-zinc-500"
        )}
      >
        <Icon className="size-7" aria-hidden />
        <span className="text-base">{meta.label}</span>
      </div>
    )
  }

  if (status === "processing") {
    return (
      <div
        role="status"
        aria-label={label}
        className={cn(
          SLOT_BOX,
          "flex flex-col items-center justify-center gap-2 bg-zinc-800 text-white"
        )}
      >
        <Loader2Icon className="size-7 animate-spin" aria-hidden />
        <span className="text-base font-semibold">{meta.label}</span>
      </div>
    )
  }

  if (status === "empty") {
    return (
      <button
        type="button"
        onClick={open}
        aria-label={label}
        className={cn(
          SLOT_BOX,
          "flex w-full flex-col items-center justify-center gap-2 border-2 border-dashed border-zinc-300 bg-white active:bg-zinc-50"
        )}
      >
        {!meta.required && (
          <span className="absolute top-3 left-3 rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-medium text-zinc-700">
            Opsional
          </span>
        )}
        <span className="flex size-11 items-center justify-center rounded-full bg-red-50 text-primary">
          <PlusIcon className="size-6" aria-hidden />
        </span>
        <span className="text-base font-semibold text-zinc-900">
          {meta.label}
        </span>
      </button>
    )
  }

  // Status dengan pratinjau foto: draft / queued / uploading / failed / sent.
  return (
    <div
      className={cn(
        SLOT_BOX,
        "bg-zinc-800",
        status === "draft" && "ring-2 ring-amber-500 ring-inset"
      )}
    >
      <PhotoSlotPreview url={state.previewUrl} icon={Icon} />

      <button
        type="button"
        onClick={open}
        aria-label={label}
        className="absolute inset-0 z-10 rounded-2xl focus-visible:ring-3 focus-visible:ring-primary/50 focus-visible:outline-none"
      />

      {status === "sent" && (
        <span className="pointer-events-none absolute top-2.5 right-2.5 z-20 flex size-7 items-center justify-center rounded-full bg-green-600 text-white">
          <CheckIcon className="size-4" strokeWidth={3} aria-hidden />
        </span>
      )}
      {status === "failed" && retry && (
        <button
          type="button"
          onClick={retry}
          className="absolute top-2 right-2 z-20 inline-flex h-11 items-center gap-1.5 rounded-xl bg-white px-3 text-sm font-semibold text-zinc-900 shadow-sm active:bg-zinc-100"
        >
          <RotateCwIcon className="size-4" aria-hidden />
          Ulangi
        </button>
      )}

      <div
        className={cn(
          "pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-zinc-950/90 px-3.5 py-2.5",
          status === "draft" && "inset-x-0.5 bottom-0.5 rounded-b-[14px]"
        )}
      >
        <p className="truncate text-base font-semibold text-white">
          {meta.label}
        </p>
        <PhotoSlotStatus state={state} progress={progress} />
      </div>
    </div>
  )
}
