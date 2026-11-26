import { CloudOffIcon } from "lucide-react"

import { useOnlineStatus } from "@/shared/hooks/useOnlineStatus"

/** Badge status koneksi di header merah (SPEC C.6). */
export function NetworkBadge() {
  const online = useOnlineStatus()

  if (online) {
    return (
      <span className="inline-flex h-8 items-center gap-2 rounded-full bg-white/15 px-3 text-sm font-medium text-white">
        <span className="size-2 rounded-full bg-green-400" aria-hidden />
        Online
      </span>
    )
  }

  return (
    <span className="inline-flex h-8 items-center gap-1.5 rounded-full bg-amber-100 px-3 text-sm font-semibold text-amber-900">
      <CloudOffIcon className="size-4" aria-hidden />
      Offline
    </span>
  )
}
