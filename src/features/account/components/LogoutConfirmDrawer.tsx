import { Button } from "@/components/ui/button"
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
} from "@/components/ui/drawer"

interface LogoutConfirmDrawerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Jumlah foto belum terkirim. */
  unsentCount: number
  onConfirm: () => void
}

/** Konfirmasi keluar saat antrean masih berisi (SPEC C.2 langkah 5). */
export function LogoutConfirmDrawer({
  open,
  onOpenChange,
  unsentCount,
  onConfirm,
}: LogoutConfirmDrawerProps) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="data-[swipe-direction=down]:rounded-t-[28px]">
        <div className="flex flex-col px-5 pb-[calc(1rem+env(safe-area-inset-bottom))]">
          <div
            className="mx-auto mt-3 h-1 w-10 rounded-full bg-zinc-300"
            aria-hidden
          />
          <DrawerTitle className="pt-5 font-sans text-xl font-bold text-zinc-900">
            Keluar dari akun?
          </DrawerTitle>
          <DrawerDescription className="pt-1 text-base text-pretty text-zinc-700">
            Masih ada {unsentCount} foto belum terkirim. Keluar tetap
            menyimpannya di HP ini. Sebaiknya tunggu sinyal sampai semua foto
            terkirim.
          </DrawerDescription>
          <Button
            className="mt-5 h-[50px] w-full rounded-xl text-base font-semibold"
            onClick={() => onOpenChange(false)}
          >
            Tunggu sinyal
          </Button>
          <Button
            variant="ghost"
            className="mt-2 h-[50px] w-full rounded-xl text-base font-semibold text-primary"
            onClick={onConfirm}
          >
            Keluar
          </Button>
        </div>
      </DrawerContent>
    </Drawer>
  )
}
