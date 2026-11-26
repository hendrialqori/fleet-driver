import { Drawer, DrawerContent } from "@/components/ui/drawer"

import { VehiclePickerBody } from "./VehiclePickerBody"

interface VehiclePickerDrawerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  selectedPlate: string | null
  onConfirm: (plate: string) => void
}

export function VehiclePickerDrawer({
  open,
  onOpenChange,
  selectedPlate,
  onConfirm,
}: VehiclePickerDrawerProps) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="data-[swipe-axis=y]:[--drawer-content-max-height:calc(100dvh-3rem)] data-[swipe-direction=down]:rounded-t-[28px]">
        <VehiclePickerBody
          key={String(open)}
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
