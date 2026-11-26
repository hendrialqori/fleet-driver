import { cn } from "cn"
import { LockIcon, RefreshCwIcon } from "lucide-react"
import type { ReactNode } from "react"

import { VehicleThumb } from "./VehicleThumb"

interface VehicleCardProps {
  /** No polisi; `null` = kendaraan log sudah dihapus admin. */
  plate: string | null
  brandModel?: string | null
  photoUrl?: string | null
  locked: boolean
  /** Buka pemilih kendaraan (hanya bila tidak terkunci). */
  onChange?: () => void
  /** Banner di atas kartu (mis. antrean offline). */
  banner?: ReactNode
  /** Bagian bawah kartu (mis. progres laporan). */
  children?: ReactNode
}

/** Kartu "Kendaraan hari ini" yang menumpang di bawah header merah. */
export function VehicleCard({
  plate,
  brandModel,
  photoUrl,
  locked,
  onChange,
  banner,
  children,
}: VehicleCardProps) {
  return (
    <section
      aria-label="Kendaraan hari ini"
      className="relative overflow-hidden rounded-2xl bg-white shadow-[0_4px_16px_rgba(0,0,0,0.08)]"
    >
      {banner}
      <div className="relative flex items-start gap-4 p-4">
        <VehicleThumb photoUrl={photoUrl} className="size-[52px]" />
        <div className="min-w-0 flex-1">
          <p className="pr-28 text-sm text-zinc-600">Kendaraan hari ini</p>
          {plate ? (
            <>
              <p
                className={cn(
                  "text-2xl leading-tight font-bold tracking-wide break-words text-zinc-900",
                  !locked && onChange && "pr-24"
                )}
              >
                {plate}
              </p>
              {brandModel && (
                <p className="text-base leading-snug text-zinc-600">
                  {brandModel}
                </p>
              )}
            </>
          ) : (
            <p className="text-base font-semibold text-zinc-900">
              Kendaraan tidak ditemukan. Hubungi admin fleet.
            </p>
          )}
        </div>
        {locked ? (
          <span className="absolute top-3.5 right-4 inline-flex h-7 items-center gap-1.5 rounded-full bg-zinc-100 px-3 text-sm text-zinc-700">
            <LockIcon className="size-4" aria-hidden />
            Terkunci
          </span>
        ) : (
          onChange && (
            <button
              type="button"
              onClick={onChange}
              className="absolute top-2.5 right-3 inline-flex h-11 items-center gap-1.5 rounded-xl border border-zinc-200 px-3 text-sm font-medium text-zinc-900 active:bg-zinc-50"
            >
              <RefreshCwIcon className="size-4" aria-hidden />
              Ganti
            </button>
          )
        )}
      </div>
      {children && <div className="border-t border-zinc-200">{children}</div>}
    </section>
  )
}
