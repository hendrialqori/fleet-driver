import { cn } from "cn"
import { PlusIcon } from "lucide-react"
import { Link, useSearchParams } from "react-router"

import { buttonVariants } from "@/components/ui/button"

import { useServicePermissions } from "../hooks/useServicePermissions"
import type { ServiceListScope } from "../types"
import { ServiceActionBar } from "./ServiceActionBar"
import { PageHeader } from "@/components/PageHeader"
import { ServiceRequestList } from "./ServiceRequestList"

const TABS: { scope: ServiceListScope; label: string }[] = [
  { scope: "mine", label: "Pengajuan saya" },
  { scope: "approval", label: "Perlu approve" },
]

/**
 * Daftar pengajuan service. Driver dengan `service-requests:approve` mendapat
 * tab kedua "Perlu approve" (`?tab=approval`, tetap terpilih saat kembali dari detail).
 */
export function ServicePage() {
  const { canApprove, canCreate } = useServicePermissions()
  const [params, setParams] = useSearchParams()
  const scope: ServiceListScope =
    canApprove && params.get("tab") === "approval" ? "approval" : "mine"

  return (
    <>
      <PageHeader title="Service" />
      <div className="flex flex-1 flex-col px-4 pt-5">
        {canApprove && (
          <div
            role="tablist"
            aria-label="Daftar pengajuan"
            className="mb-4 grid grid-cols-2 gap-1 rounded-xl bg-zinc-200/70 p-1"
          >
            {TABS.map((tab) => (
              <button
                key={tab.scope}
                type="button"
                role="tab"
                aria-selected={scope === tab.scope}
                onClick={() =>
                  setParams(
                    tab.scope === "approval" ? { tab: "approval" } : {},
                    { replace: true }
                  )
                }
                className={cn(
                  "h-11 rounded-lg text-base font-semibold",
                  scope === tab.scope
                    ? "bg-white text-zinc-900 shadow-sm"
                    : "text-zinc-600"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}

        <ServiceRequestList key={scope} scope={scope} />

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
