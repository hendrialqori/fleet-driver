import { useSyncExternalStore } from "react"

import { isOnline, subscribeNetworkStatus } from "@/shared/lib/networkStatus"

/** `true` bila HP online dan request terakhir tidak gagal karena jaringan. */
export function useOnlineStatus(): boolean {
  return useSyncExternalStore(subscribeNetworkStatus, isOnline, () => true)
}
