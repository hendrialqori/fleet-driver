import { CameraIcon, ImageIcon } from "lucide-react"

import { PhotoSourceOption } from "@/components/PhotoSourceOption"
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
} from "@/components/ui/drawer"

/** Pilih sumber foto pengajuan: kamera atau galeri (boleh beberapa foto). */
export function PhotoSourceSheet({
  open,
  onOpenChange,
  title,
  onCamera,
  onGallery,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  /** Dipanggil langsung di handler klik (memicu `<input>.click()`). */
  onCamera: () => void
  onGallery: () => void
}) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="data-[swipe-direction=down]:rounded-t-[28px]">
        <div className="flex flex-col px-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
          <div
            className="mx-auto mt-3 h-1 w-10 rounded-full bg-zinc-300"
            aria-hidden
          />
          <div className="px-1 pt-4 pb-4">
            <DrawerTitle className="font-sans text-xl font-bold text-zinc-900">
              {title}
            </DrawerTitle>
            <DrawerDescription className="text-base text-zinc-600">
              Ambil foto atau pilih dari galeri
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
          </div>
          <DrawerClose className="mt-4 h-12.5 w-full rounded-xl bg-zinc-100 text-base font-semibold text-zinc-900 active:bg-zinc-200">
            Batal
          </DrawerClose>
        </div>
      </DrawerContent>
    </Drawer>
  )
}
