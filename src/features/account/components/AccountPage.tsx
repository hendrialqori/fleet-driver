import { cn } from "cn"
import {
  DatabaseIcon,
  DownloadIcon,
  LogOutIcon,
  RefreshCwIcon,
  UploadCloudIcon,
} from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

import { PageHeader } from "@/components/PageHeader"
import {
  DriverAvatar,
  DriverPositionBadge,
  logout,
  useSession,
} from "@/features/auth"
import {
  disablePushBeforeLogout,
  NotificationSettingsCard,
} from "@/features/notification"
import { useDrafts } from "@/features/report"
import { UploadQueueDrawer, useUploadQueue } from "@/features/upload-queue"
import { useSyncVehicles } from "@/features/vehicle"
import { useInstallPrompt } from "@/shared/hooks/useInstallPrompt"
import { isApiError } from "@/shared/lib/api"
import { formatDate, formatTime, isTodayWIB } from "@/shared/utils/datetime"

import { AccountMenuItem } from "./AccountMenuItem"
import { LogoutConfirmDrawer } from "./LogoutConfirmDrawer"

const sizeFormat = new Intl.NumberFormat("id-ID", {
  maximumFractionDigits: 1,
  minimumFractionDigits: 1,
})

/** Akun (SPEC C.10). */
export function AccountPage() {
  const { driver } = useSession()
  const queue = useUploadQueue()
  const { drafts } = useDrafts()
  const [queueOpen, setQueueOpen] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const fleet = useSyncVehicles()
  // Menu pasang hanya bila dialog pasang tersedia (belum terpasang, Chromium).
  const install = useInstallPrompt()

  // Foto antrean + draf yang tersimpan di HP ini.
  const storedBytes =
    queue.items.reduce((sum, i) => sum + i.blob.size, 0) +
    Object.values(drafts).reduce((sum, d) => sum + (d?.blob.size ?? 0), 0)
  const unsent = queue.pendingCount + queue.failedCount
  const queueBadge = queue.items.length

  async function handleSyncFleet() {
    if (fleet.syncing) return
    try {
      const vehicles = await fleet.sync()
      toast.success(`Data kendaraan diperbarui · ${vehicles.length} kendaraan`)
    } catch (error) {
      toast.error(
        isApiError(error) && error.kind !== "unauthorized"
          ? error.message
          : "Data kendaraan gagal diperbarui. Coba lagi."
      )
    }
  }

  /** Hapus langganan push HP ini di server selagi token ada, lalu keluar. */
  async function signOut() {
    if (signingOut) return
    setSigningOut(true)
    await disablePushBeforeLogout()
    logout()
  }

  function handleLogout() {
    if (unsent > 0) setConfirmOpen(true)
    else void signOut()
  }

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader title="Akun" />

      <div className="flex flex-1 flex-col px-4 pt-4">
        <section
          aria-label="Profil"
          className="flex items-center gap-4 rounded-2xl border border-zinc-200 bg-white p-4"
        >
          <DriverAvatar
            driver={driver}
            className="size-14 bg-red-50 text-2xl text-primary"
          />
          <div className="min-w-0">
            <p className="truncate text-xl font-bold text-zinc-900">
              {driver?.fullname}
            </p>
            <p className="truncate text-base text-zinc-600">
              @{driver?.username}
            </p>
            <DriverPositionBadge driver={driver} className="mt-1.5" />
          </div>
        </section>

        <h2 className="px-1 pt-6 pb-2 text-sm font-semibold tracking-wider text-zinc-600 uppercase">
          Aplikasi
        </h2>
        <div className="divide-y divide-zinc-200 overflow-hidden rounded-2xl border border-zinc-200 bg-white">
          <AccountMenuItem
            icon={UploadCloudIcon}
            label="Antrian unggah"
            chevron
            onClick={() => setQueueOpen(true)}
            trailing={
              queueBadge > 0 ? (
                <span className="flex size-7 items-center justify-center rounded-full bg-amber-100 text-sm font-semibold text-amber-900">
                  {queueBadge}
                  <span className="sr-only"> foto</span>
                </span>
              ) : undefined
            }
          />
          {install.canInstall && (
            <AccountMenuItem
              icon={DownloadIcon}
              label="Pasang aplikasi di HP"
              chevron
              onClick={() => void install.promptInstall()}
            />
          )}
          <AccountMenuItem
            icon={RefreshCwIcon}
            iconClassName={cn(fleet.syncing && "animate-spin")}
            label="Sinkronkan kendaraan"
            onClick={() => void handleSyncFleet()}
            disabled={fleet.syncing}
            trailing={
              fleet.syncedAt !== null && (
                <span className="text-sm text-zinc-600">
                  {isTodayWIB(fleet.syncedAt)
                    ? formatTime(fleet.syncedAt)
                    : formatDate(fleet.syncedAt)}
                </span>
              )
            }
          />
          <AccountMenuItem
            icon={DatabaseIcon}
            label="Penyimpanan offline"
            trailing={
              <span className="text-sm text-zinc-600">
                {sizeFormat.format(storedBytes / (1024 * 1024))} MB
              </span>
            }
          />
        </div>

        <NotificationSettingsCard />

        <h2 className="px-1 pt-6 pb-2 text-sm font-semibold tracking-wider text-zinc-600 uppercase">
          Akun
        </h2>
        <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white">
          <AccountMenuItem
            icon={LogOutIcon}
            label={signingOut ? "Keluar…" : "Keluar"}
            destructive
            onClick={handleLogout}
            disabled={signingOut}
          />
        </div>
        <p className="px-1 pt-3 text-sm text-zinc-600">
          Foto yang belum terkirim tetap tersimpan di HP ini.
        </p>

        <footer className="mt-auto flex items-center justify-center gap-2 pt-10 pb-6 text-sm text-zinc-600">
          <img src="/logo-pb1.png" alt="" className="size-7 rounded-full" />
          CV. Putra Borneo Satu · v{__APP_VERSION__}
        </footer>
      </div>

      <UploadQueueDrawer open={queueOpen} onOpenChange={setQueueOpen} />
      <LogoutConfirmDrawer
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        unsentCount={unsent}
        onConfirm={() => {
          setConfirmOpen(false)
          void signOut()
        }}
      />
    </div>
  )
}
