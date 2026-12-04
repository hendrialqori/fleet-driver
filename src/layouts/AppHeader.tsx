import hornbill from "@/assets/hornbill-white.png"
import { DriverAvatar, DriverPositionBadge, useSession } from "@/features/auth"
import { NetworkBadge } from "@/features/upload-queue"
import { formatLongDate } from "@/shared/utils/datetime"

/**
 * Header merah halaman Laporan: avatar, sapaan, tanggal WIB, status koneksi.
 * Bagian bawahnya sengaja kosong (pb-16) agar kartu kendaraan bisa menumpang.
 */
export function AppHeader() {
  const { driver } = useSession()

  return (
    <header className="relative overflow-hidden bg-primary px-5 pt-[calc(env(safe-area-inset-top)+20px)] pb-16 text-white">
      <img
        src={hornbill}
        alt=""
        aria-hidden
        className="pointer-events-none absolute -top-6 -right-16 h-56 w-auto select-none"
      />
      <div className="relative flex items-center gap-3">
        <DriverAvatar driver={driver} className="size-11 bg-white/20 text-lg" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-lg leading-tight font-bold">
            Halo, {driver?.fullname ?? "Driver"}
          </p>
          <p className="truncate text-sm text-white/90">
            {formatLongDate(new Date())}
          </p>
          <DriverPositionBadge
            driver={driver}
            tone="onPrimary"
            className="mt-1.5"
          />
        </div>
        <NetworkBadge />
      </div>
    </header>
  )
}
