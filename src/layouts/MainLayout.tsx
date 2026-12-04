import { Outlet, useLocation } from "react-router"

import {
  usePushResync,
  useUnreadNotificationCount,
} from "@/features/notification"
import { useDraftMaintenance, useDrafts } from "@/features/report"
import { useServicePermissions } from "@/features/service"
import { useQueueRunner } from "@/features/upload-queue"

import { AppHeader } from "./AppHeader"
import { BottomNav } from "./BottomNav"

/**
 * Layout halaman setelah login: header merah (hanya Laporan) + konten +
 * BottomNav. Subhalaman Service (form/detail) tanpa BottomNav: tombol aksinya
 * menempel di bawah layar (desain). Menu Approval hanya untuk supervisor.
 */
export function MainLayout() {
  const { pathname } = useLocation()
  const isReport = pathname === "/"
  const showNav = !pathname.startsWith("/service/")
  const { count: draftCount } = useDrafts()
  const unreadNotifications = useUnreadNotificationCount()
  const { canApprove, pendingApprovalCount } = useServicePermissions()
  usePushResync()
  useDraftMaintenance()
  useQueueRunner()

  return (
    <div className="flex min-h-svh flex-col bg-zinc-100 text-zinc-900">
      {isReport && <AppHeader />}
      <main
        className={
          showNav
            ? "mx-auto flex w-full max-w-md flex-1 flex-col pb-[calc(4rem+env(safe-area-inset-bottom))]"
            : "mx-auto flex w-full max-w-md flex-1 flex-col"
        }
      >
        <Outlet />
      </main>
      {showNav && (
        <BottomNav
          reportDot={draftCount > 0}
          notificationCount={unreadNotifications}
          showApproval={canApprove}
          approvalCount={pendingApprovalCount}
        />
      )}
    </div>
  )
}
