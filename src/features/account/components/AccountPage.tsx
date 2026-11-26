import { LogOutIcon } from "lucide-react"

import { DriverAvatar, logout, useSession } from "@/features/auth"

/** Akun. Isi lengkap dibangun di Fase 7. */
export function AccountPage() {
  const { driver } = useSession()

  return (
    <>
      <header className="flex items-center gap-4 border-b border-zinc-200 bg-white px-5 pt-[calc(env(safe-area-inset-top)+24px)] pb-6">
        <DriverAvatar
          driver={driver}
          className="size-14 bg-red-50 text-2xl text-primary"
        />
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-bold">{driver?.fullname}</h1>
          <p className="truncate text-base text-zinc-600">
            @{driver?.username} · Driver
          </p>
        </div>
      </header>
      <div className="px-4 pt-6">
        <button
          type="button"
          onClick={logout}
          className="flex h-14 w-full items-center gap-4 rounded-2xl border border-zinc-200 bg-white px-4 text-left text-base font-medium text-primary"
        >
          <LogOutIcon className="size-6" aria-hidden />
          Keluar
        </button>
      </div>
    </>
  )
}
