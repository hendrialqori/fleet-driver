import { UploadCloudIcon, XIcon } from "lucide-react"
import { useMemo } from "react"

import { Button } from "@/components/ui/button"
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
} from "@/components/ui/drawer"
import { useObjectUrls } from "@/shared/hooks/useObjectUrls"
import { formatTime } from "@/shared/utils/datetime"

import { useUploadQueue } from "../hooks/useUploadQueue"
import { UploadQueueItemRow } from "./UploadQueueItemRow"

interface UploadQueueDrawerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** Daftar antrean upload (SPEC C.6). */
export function UploadQueueDrawer({
  open,
  onOpenChange,
}: UploadQueueDrawerProps) {
  const queue = useUploadQueue()

  const blobs = useMemo(() => {
    const map: Record<string, Blob> = {}
    if (open) for (const item of queue.items) map[item.id] = item.blob
    return map
  }, [open, queue.items])
  const thumbs = useObjectUrls(blobs)

  const canRetry = queue.items.some(
    (i) => i.status === "pending" || i.status === "failed"
  )

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="data-[swipe-direction=down]:rounded-t-[28px]">
        <div className="flex min-h-0 flex-1 flex-col px-5 pb-[calc(1rem+env(safe-area-inset-bottom))]">
          <div
            className="mx-auto mt-3 h-1 w-10 shrink-0 rounded-full bg-zinc-300"
            aria-hidden
          />
          <div className="flex items-start justify-between gap-3 pt-5">
            <div className="min-w-0 flex-1">
              <DrawerTitle className="font-sans text-xl font-bold text-zinc-900">
                Antrian unggah
              </DrawerTitle>
              <DrawerDescription className="text-base text-pretty text-zinc-600">
                Foto aman di HP. Jangan hapus data browser.
              </DrawerDescription>
            </div>
            <DrawerClose
              aria-label="Tutup"
              className="-mt-1 -mr-2 flex size-11 shrink-0 items-center justify-center rounded-full text-zinc-700 active:bg-zinc-100"
            >
              <XIcon className="size-6" />
            </DrawerClose>
          </div>

          <div className="mt-4 min-h-0 flex-1 overflow-y-auto overscroll-contain">
            {queue.items.length === 0 ? (
              <p className="rounded-2xl border border-zinc-200 px-4 py-8 text-center text-base text-zinc-600">
                Semua foto sudah terkirim.
              </p>
            ) : (
              <ul className="divide-y divide-zinc-200 rounded-2xl border border-zinc-200">
                {queue.items.map((item) => (
                  <UploadQueueItemRow
                    key={item.id}
                    item={item}
                    thumbUrl={thumbs[item.id]}
                    progress={queue.progress[item.id]}
                    onRetry={() => void queue.retry(item.id)}
                    onRemove={() => void queue.remove(item.id)}
                  />
                ))}
              </ul>
            )}
          </div>

          <Button
            className="mt-4 h-[50px] w-full shrink-0 gap-2 rounded-xl text-base font-semibold"
            disabled={!canRetry}
            onClick={() => void queue.retryAll()}
          >
            <UploadCloudIcon className="size-5" aria-hidden />
            Coba kirim sekarang
          </Button>
          {queue.lastAttemptAt && (
            <p className="pt-2 text-center text-sm text-zinc-600">
              Terakhir dicoba {formatTime(queue.lastAttemptAt)}
              {queue.pendingCount > 0 && " · dicoba lagi otomatis"}
            </p>
          )}
        </div>
      </DrawerContent>
    </Drawer>
  )
}
