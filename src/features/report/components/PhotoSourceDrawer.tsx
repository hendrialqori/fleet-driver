import {
  CameraIcon,
  DownloadIcon,
  EyeIcon,
  ImageIcon,
  XIcon,
} from "lucide-react"

import { PhotoSourceOption } from "@/components/PhotoSourceOption"
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
} from "@/components/ui/drawer"

import type { PhotoFieldMeta } from "../constants"

interface PhotoSourceDrawerProps {
  open: boolean
  /** Kotak yang dipilih (dipertahankan saat animasi tutup). */
  meta: PhotoFieldMeta | null
  onOpenChange: (open: boolean) => void
  /** Dipanggil langsung di handler klik (memicu `<input>.click()`). */
  onCamera: () => void
  onGallery: () => void
  /** Ada bila kotak sudah terisi. */
  onView?: () => void
  /** Ada bila kotak sudah terisi (draf, antrean, atau terkirim). */
  onDownload?: () => void
  /** Ada bila kotak berstatus draf. */
  onDiscardDraft?: () => void
}

export function PhotoSourceDrawer({
  open,
  meta,
  onOpenChange,
  onCamera,
  onGallery,
  onView,
  onDownload,
  onDiscardDraft,
}: PhotoSourceDrawerProps) {
  return (
    <Drawer open={open && meta !== null} onOpenChange={onOpenChange}>
      <DrawerContent className="data-[swipe-direction=down]:rounded-t-[28px]">
        <div className="flex flex-col px-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
          <div
            className="mx-auto mt-3 h-1 w-10 rounded-full bg-zinc-300"
            aria-hidden
          />
          <div className="px-1 pt-4 pb-4">
            <DrawerTitle className="font-sans text-xl font-bold text-zinc-900">
              {meta?.label}
            </DrawerTitle>
            <DrawerDescription className="text-base text-zinc-600">
              {meta?.hint}
            </DrawerDescription>
          </div>

          <div className="flex flex-col gap-2.5">
            <PhotoSourceOption
              icon={CameraIcon}
              title="Kamera"
              iconClassName="bg-primary text-white"
              onClick={onCamera}
            />
            <PhotoSourceOption
              icon={ImageIcon}
              title="Galeri"
              iconClassName="bg-red-50 text-primary"
              onClick={onGallery}
            />
            {onView && (
              <PhotoSourceOption
                icon={EyeIcon}
                title="Lihat foto"
                iconClassName="bg-zinc-100 text-zinc-700"
                onClick={onView}
              />
            )}
            {onDownload && (
              <PhotoSourceOption
                icon={DownloadIcon}
                title="Unduh foto"
                iconClassName="bg-zinc-100 text-zinc-700"
                onClick={onDownload}
              />
            )}
            {onDiscardDraft && (
              <PhotoSourceOption
                icon={XIcon}
                title="Batalkan draf"
                iconClassName="bg-zinc-100 text-zinc-700"
                onClick={onDiscardDraft}
              />
            )}
          </div>

          <DrawerClose className="mt-4 h-12.5 w-full rounded-xl bg-zinc-100 text-base font-semibold text-zinc-900 active:bg-zinc-200">
            Batal
          </DrawerClose>
        </div>
      </DrawerContent>
    </Drawer>
  )
}
