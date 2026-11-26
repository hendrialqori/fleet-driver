import { CameraIcon, EyeIcon, ImageIcon, XIcon } from "lucide-react"

import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
} from "@/components/ui/drawer"

import type { PhotoFieldMeta } from "../constants"
import { PhotoSourceOption } from "./PhotoSourceOption"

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
  onDiscardDraft,
}: PhotoSourceDrawerProps) {
  const Icon = meta?.icon

  return (
    <Drawer open={open && meta !== null} onOpenChange={onOpenChange}>
      <DrawerContent className="data-[swipe-direction=down]:rounded-t-[28px]">
        <div className="flex flex-col px-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
          <div
            className="mx-auto mt-3 h-1 w-10 rounded-full bg-zinc-300"
            aria-hidden
          />
          <div className="flex items-center gap-4 px-1 pt-5 pb-5">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-red-50 text-primary">
              {Icon && <Icon className="size-6" aria-hidden />}
            </span>
            <div className="min-w-0">
              <DrawerTitle className="font-sans text-xl font-bold text-zinc-900">
                {meta?.label}
              </DrawerTitle>
              <DrawerDescription className="text-base text-zinc-600">
                {meta?.hint}
              </DrawerDescription>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <PhotoSourceOption
              icon={CameraIcon}
              title="Kamera"
              subtitle="Ambil foto langsung"
              iconClassName="bg-primary text-white"
              onClick={onCamera}
            />
            <PhotoSourceOption
              icon={ImageIcon}
              title="Upload dari galeri"
              subtitle="JPG, PNG, atau WEBP"
              iconClassName="bg-red-50 text-primary"
              onClick={onGallery}
            />
            {onView && (
              <PhotoSourceOption
                icon={EyeIcon}
                title="Lihat foto"
                subtitle="Tampilkan layar penuh"
                iconClassName="bg-zinc-100 text-zinc-700"
                onClick={onView}
              />
            )}
            {onDiscardDraft && (
              <PhotoSourceOption
                icon={XIcon}
                title="Batalkan draf"
                subtitle="Kembali ke foto sebelumnya"
                iconClassName="bg-zinc-100 text-zinc-700"
                onClick={onDiscardDraft}
              />
            )}
          </div>

          <DrawerClose className="mt-4 h-[50px] w-full rounded-xl bg-zinc-100 text-base font-semibold text-zinc-900 active:bg-zinc-200">
            Batal
          </DrawerClose>
        </div>
      </DrawerContent>
    </Drawer>
  )
}
