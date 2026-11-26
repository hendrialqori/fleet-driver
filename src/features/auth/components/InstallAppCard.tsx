import { DownloadIcon } from "lucide-react"

import { useInstallPrompt } from "@/shared/hooks/useInstallPrompt"

/** Kartu "Pasang di HP" di halaman Login; tersembunyi bila tidak bisa dipasang. */
export function InstallAppCard() {
  const { canInstall, promptInstall } = useInstallPrompt()
  if (!canInstall) return null

  return (
    <section className="flex items-center gap-4 rounded-2xl bg-zinc-100 p-3.5">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-white text-primary">
        <DownloadIcon className="size-5" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-base font-semibold text-zinc-900">Pasang di HP</p>
        <p className="text-sm text-zinc-600">
          Buka lebih cepat, tetap jalan saat offline
        </p>
      </div>
      <button
        type="button"
        onClick={() => void promptInstall()}
        className="h-11 shrink-0 rounded-xl border border-zinc-300 bg-white px-4 text-base font-semibold text-zinc-900 active:bg-zinc-50"
      >
        Pasang
      </button>
    </section>
  )
}
