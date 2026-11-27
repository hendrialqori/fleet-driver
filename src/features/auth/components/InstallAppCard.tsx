import { DownloadIcon } from "lucide-react"

import { useInstallPrompt } from "@/shared/hooks/useInstallPrompt"

/**
 * Kartu "Pasang di HP" di halaman Login. Seluruh kartu adalah tombol: ketuk →
 * langsung dialog pasang dari browser. Hanya tampil bila browser menyediakan
 * dialog pasang (`beforeinstallprompt`) dan aplikasi belum terpasang.
 */
export function InstallAppCard() {
  const { canInstall, promptInstall } = useInstallPrompt()
  if (!canInstall) return null

  return (
    <button
      type="button"
      onClick={() => void promptInstall()}
      className="flex w-full items-center gap-4 rounded-2xl bg-zinc-100 p-3.5 text-left active:bg-zinc-200"
    >
      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-white text-primary">
        <DownloadIcon className="size-5" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-base font-semibold text-zinc-900">
          Pasang di HP
        </span>
        <span className="block text-sm text-zinc-600">
          Buka lebih cepat, tetap jalan saat offline
        </span>
      </span>
    </button>
  )
}
