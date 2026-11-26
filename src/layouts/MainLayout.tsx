import { Outlet, useLocation } from "react-router"

import { AppHeader } from "./AppHeader"
import { BottomNav } from "./BottomNav"

/** Layout halaman setelah login: header merah (hanya Laporan) + konten + BottomNav. */
export function MainLayout() {
  const { pathname } = useLocation()
  const isReport = pathname === "/"

  return (
    <div className="flex min-h-svh flex-col bg-zinc-100 text-zinc-900">
      {isReport && <AppHeader />}
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col pb-[calc(4rem+env(safe-area-inset-bottom))]">
        <Outlet />
      </main>
      <BottomNav />
    </div>
  )
}
