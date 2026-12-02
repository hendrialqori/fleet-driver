import { ArrowLeftIcon } from "lucide-react"
import type { ReactNode } from "react"
import { useNavigate } from "react-router"

import hornbill from "@/assets/hornbill-white.png"

interface PageHeaderProps {
  title: string
  /** Tombol di kanan judul, mis. "Tandai dibaca". */
  action?: ReactNode
  /**
   * Tampilkan tombol kembali (subhalaman). Kembali ke halaman sebelumnya;
   * nilai ini dipakai bila halaman dibuka langsung tanpa riwayat.
   */
  backTo?: string
}

/**
 * Header merah halaman selain Laporan (Akun, Service, Notifikasi, subhalaman
 * Service): judul + aksen rangkong, tinggi sama di semua menu.
 */
export function PageHeader({ title, action, backTo }: PageHeaderProps) {
  const navigate = useNavigate()

  function goBack() {
    // react-router menyimpan indeks riwayat di history.state.idx.
    const state: unknown = window.history.state
    const idx =
      typeof state === "object" && state !== null && "idx" in state
        ? Number(state.idx)
        : 0
    if (idx > 0) void navigate(-1)
    else if (backTo) void navigate(backTo, { replace: true })
  }

  return (
    <header className="relative overflow-hidden bg-primary px-5 pt-[env(safe-area-inset-top)] text-white">
      <img
        src={hornbill}
        alt=""
        aria-hidden
        className="pointer-events-none absolute -top-6 -right-16 h-44 w-auto opacity-60 select-none"
      />
      <div className="relative flex h-[72px] items-center gap-3">
        {backTo && (
          <button
            type="button"
            onClick={goBack}
            aria-label="Kembali"
            className="-ml-2 flex size-11 shrink-0 items-center justify-center rounded-full active:bg-white/15"
          >
            <ArrowLeftIcon className="size-6" aria-hidden />
          </button>
        )}
        <h1
          className={
            backTo
              ? "min-w-0 flex-1 truncate text-xl font-bold"
              : "min-w-0 flex-1 truncate text-2xl font-bold"
          }
        >
          {title}
        </h1>
        {action}
      </div>
    </header>
  )
}
