import { Drawer, DrawerContent } from "@/components/ui/drawer"
import type { ServiceRequest } from "@/shared/types/api"

import { CompleteServiceForm } from "./CompleteServiceForm"

/** Drawer "Isi jam pulang & selesaikan" (sekaligus konfirmasi). */
export function CompleteServiceDrawer({
  open,
  onOpenChange,
  request,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  request: ServiceRequest
}) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="data-[swipe-direction=down]:rounded-t-[28px]">
        {/* key: tanggal/jam awal = saat drawer dibuka. */}
        <CompleteServiceForm
          key={String(open)}
          request={request}
          onDone={() => onOpenChange(false)}
        />
      </DrawerContent>
    </Drawer>
  )
}
