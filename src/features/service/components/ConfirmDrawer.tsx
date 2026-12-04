import { Loader2Icon } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
} from "@/components/ui/drawer"

interface ConfirmDrawerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: string
  confirmLabel: string
  pending?: boolean
  onConfirm: () => void
}

/** Konfirmasi sebelum aksi dikirim ke server (Approve, Hapus). */
export function ConfirmDrawer({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  pending = false,
  onConfirm,
}: ConfirmDrawerProps) {
  return (
    <Drawer
      open={open}
      onOpenChange={(next) => {
        if (!pending) onOpenChange(next)
      }}
    >
      <DrawerContent>
        <div className="flex flex-col px-5 pb-[calc(1rem+env(safe-area-inset-bottom))]">
          <DrawerTitle className="pt-5">{title}</DrawerTitle>
          <DrawerDescription className="pt-1 text-base text-pretty text-zinc-700">
            {description}
          </DrawerDescription>
          <Button
            className="mt-5 h-[50px] w-full rounded-xl text-base font-semibold"
            disabled={pending}
            onClick={onConfirm}
          >
            {pending && (
              <Loader2Icon className="size-5 animate-spin" aria-hidden />
            )}
            {confirmLabel}
          </Button>
          <Button
            variant="ghost"
            className="mt-2 h-[50px] w-full rounded-xl text-base font-semibold"
            disabled={pending}
            onClick={() => onOpenChange(false)}
          >
            Batal
          </Button>
        </div>
      </DrawerContent>
    </Drawer>
  )
}
