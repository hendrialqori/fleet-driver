import { cn } from "cn"
import { Navigate, useSearchParams } from "react-router"

import { PageHeader } from "@/components/PageHeader"

import { useServicePermissions } from "../hooks/useServicePermissions"
import { ApprovalList } from "./ApprovalList"

/**
 * Menu Approval (`/approval`), khusus supervisor: tab "Perlu approve" (badge
 * = `pending_approval_count`) dan "Riwayat" (`?tab=riwayat`, tetap terpilih
 * saat kembali dari detail). Pengajuan supervisor driver tidak muncul di sini
 * (diputuskan admin).
 */
export function ApprovalPage() {
  const { canApprove, pendingApprovalCount } = useServicePermissions()
  const [params, setParams] = useSearchParams()
  const history = params.get("tab") === "riwayat"

  if (!canApprove) return <Navigate to="/service" replace />

  const badge = pendingApprovalCount > 99 ? "99+" : String(pendingApprovalCount)
  const tabs = [
    { history: false, label: "Perlu approve" },
    { history: true, label: "Riwayat" },
  ]

  return (
    <>
      <PageHeader title="Approval" />
      <div className="border-b border-zinc-200 bg-white px-4 py-3">
        <div
          role="tablist"
          aria-label="Daftar approval"
          className="grid grid-cols-2 gap-1 rounded-xl bg-zinc-100 p-1"
        >
          {tabs.map((tab) => {
            const selected = history === tab.history
            return (
              <button
                key={tab.label}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() =>
                  setParams(tab.history ? { tab: "riwayat" } : {}, {
                    replace: true,
                  })
                }
                className={cn(
                  "flex h-11 items-center justify-center gap-2 rounded-lg text-base font-semibold",
                  selected
                    ? "bg-white text-zinc-900 shadow-sm"
                    : "text-zinc-600"
                )}
              >
                {tab.label}
                {!tab.history && pendingApprovalCount > 0 && (
                  <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-primary px-1.5 text-xs leading-none font-bold text-white">
                    {badge}
                    <span className="sr-only"> menunggu</span>
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </div>
      <div className="flex flex-1 flex-col px-4 pt-5" role="tabpanel">
        <ApprovalList key={String(history)} history={history} />
      </div>
    </>
  )
}
