import { Drawer, DrawerContent } from "@/components/ui/drawer"
import type { ServiceRequest } from "@/shared/types/api"

import { useServiceActions } from "../hooks/useServiceActions"
import { RejectServiceForm } from "./RejectServiceForm"

/** Bottom sheet "Tolak pengajuan" (alasan wajib). */
export function RejectServiceDrawer({
  open,
  onOpenChange,
  request,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  request: ServiceRequest
}) {
  const { reject } = useServiceActions()

  return (
    <Drawer
      open={open}
      onOpenChange={(next) => {
        // Selama dikirim, sheet tidak bisa ditutup.
        if (!reject.isPending) onOpenChange(next)
      }}
    >
      <DrawerContent className="data-[swipe-direction=down]:rounded-t-[28px]">
        {/* key: alasan dikosongkan tiap kali sheet dibuka. */}
        <RejectServiceForm
          key={String(open)}
          request={request}
          pending={reject.isPending}
          onSubmit={(reason, handlers) =>
            reject.mutate({ id: request.id, reason }, handlers)
          }
          onDone={() => onOpenChange(false)}
        />
      </DrawerContent>
    </Drawer>
  )
}
