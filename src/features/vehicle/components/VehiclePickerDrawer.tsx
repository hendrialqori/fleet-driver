import { Drawer, DrawerContent } from "@/components/ui/drawer"

import { VehiclePickerBody } from "./VehiclePickerBody"

interface VehiclePickerDrawerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  selectedPlate: string | null
  onConfirm: (plate: string) => void
}

/**
 * Pemilih kendaraan (Laporan & Service). Tinggi drawer tetap (bukan
 * mengikuti isi): base-ui menganimasikan `height` dari ukuran isi, dan isi
 * yang masih berubah saat pertama dibuka (daftar dirender, foto dimuat)
 * membuat animasi geser tersendat. Isi tidak diberi `key` per `open`: portal
 * sudah di-unmount setelah tertutup (pilihan & pencarian otomatis reset), dan
 * remount saat animasi berjalan juga membuat patah.
 */
export function VehiclePickerDrawer({
  open,
  onOpenChange,
  selectedPlate,
  onConfirm,
}: VehiclePickerDrawerProps) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="data-[swipe-axis=y]:[--drawer-content-height:calc(100dvh-3rem)] data-[swipe-axis=y]:[--drawer-content-max-height:calc(100dvh-3rem)] data-[swipe-direction=down]:rounded-t-[28px]">
        <VehiclePickerBody
          selectedPlate={selectedPlate}
          onConfirm={(plate) => {
            onConfirm(plate)
            onOpenChange(false)
          }}
        />
      </DrawerContent>
    </Drawer>
  )
}
