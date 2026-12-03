import { useEffect } from "react"

import { useAuth } from "@/features/auth"

import { resyncPush } from "../services/pushSubscription"

/** Setiap app dibuka dalam keadaan login: kirim ulang langganan push HP ini. */
export function usePushResync() {
  const driverId = useAuth()?.driver.id
  useEffect(() => {
    if (driverId !== undefined) void resyncPush(driverId)
  }, [driverId])
}
