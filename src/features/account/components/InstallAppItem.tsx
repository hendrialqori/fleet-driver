import { DownloadIcon } from "lucide-react"
import { toast } from "sonner"

import { useInstallPrompt } from "@/shared/hooks/useInstallPrompt"

import { AccountMenuItem } from "./AccountMenuItem"

/** "Pasang aplikasi di HP" (SPEC C.8, C.10). */
export function InstallAppItem() {
  const { canInstall, promptInstall, isStandalone } = useInstallPrompt()

  if (isStandalone) {
    return (
      <AccountMenuItem
        icon={DownloadIcon}
        label="Pasang aplikasi di HP"
        trailing={<span className="text-sm text-zinc-600">Terpasang</span>}
      />
    )
  }

  return (
    <AccountMenuItem
      icon={DownloadIcon}
      label="Pasang aplikasi di HP"
      chevron
      onClick={() => {
        if (canInstall) {
          void promptInstall()
        } else {
          toast.info(
            "Buka menu browser (⋮ atau Bagikan), lalu pilih “Tambahkan ke Layar Utama”."
          )
        }
      }}
    />
  )
}
