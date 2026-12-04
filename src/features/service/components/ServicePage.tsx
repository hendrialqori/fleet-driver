import { cn } from "cn"
import { PlusIcon } from "lucide-react"
import { Link } from "react-router"

import { PageHeader } from "@/components/PageHeader"
import { buttonVariants } from "@/components/ui/button"

import { useServicePermissions } from "../hooks/useServicePermissions"
import { ServiceActionBar } from "./ServiceActionBar"
import { ServiceRequestList } from "./ServiceRequestList"

/**
 * Menu Service: hanya pengajuan milik sendiri. Pengajuan yang perlu
 * diputuskan supervisor ada di menu Approval (`/approval`).
 */
export function ServicePage() {
  const { canCreate } = useServicePermissions()

  return (
    <>
      <PageHeader title="Service" />
      <div className="flex flex-1 flex-col px-4 pt-5">
        <ServiceRequestList />

        {canCreate && (
          <ServiceActionBar withNav>
            <Link
              to="/service/baru"
              className={cn(
                buttonVariants(),
                "h-[50px] flex-1 gap-2 rounded-xl text-base font-semibold"
              )}
            >
              <PlusIcon className="size-5" aria-hidden />
              Ajukan service
            </Link>
          </ServiceActionBar>
        )}
      </div>
    </>
  )
}
