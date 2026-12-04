import { useQuery } from "@tanstack/react-query"
import { useEffect, useState } from "react"

import { useAuth } from "@/features/auth"
import { queryKeys } from "@/shared/lib/queryKeys"

import { fetchPushPublicKey } from "../services/notificationApi"
import {
  disablePush,
  enablePush,
  pushUnsupportedReason,
  readPushStatus,
  type PushStatus,
} from "../services/pushSubscription"

/**
 * Status & aksi langganan push di HP ini (kartu "Notifikasi" di Akun).
 * `publicKey === null`: push belum diatur di server → kartu disembunyikan.
 * Status dibaca ulang saat app kembali terlihat (izin bisa diubah dari
 * pengaturan browser).
 */
export function usePushSubscription() {
  const driverId = useAuth()?.driver.id ?? 0
  const publicKeyQuery = useQuery({
    queryKey: queryKeys.pushPublicKey,
    queryFn: fetchPushPublicKey,
    enabled: driverId > 0,
    staleTime: Infinity,
  })
  const [status, setStatus] = useState<PushStatus | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let alive = true
    const refresh = () => {
      void readPushStatus().then((next) => {
        if (alive) setStatus(next)
      })
    }
    refresh()
    const onVisibility = () => {
      if (document.visibilityState === "visible") refresh()
    }
    document.addEventListener("visibilitychange", onVisibility)
    return () => {
      alive = false
      document.removeEventListener("visibilitychange", onVisibility)
    }
  }, [])

  const publicKey = publicKeyQuery.data ?? null

  /** Panggil langsung dari handler klik (izin butuh gestur pengguna). */
  async function enable(): Promise<void> {
    if (!publicKey || busy) return
    const pending = enablePush(publicKey)
    setBusy(true)
    // Rantai promise, bukan try/finally (belum didukung React Compiler).
    await pending.then((next) => setStatus(next)).finally(() => setBusy(false))
  }

  async function disable(): Promise<void> {
    if (busy) return
    setBusy(true)
    await disablePush()
      .then(() => setStatus("off"))
      .finally(() => setBusy(false))
  }

  return {
    status,
    publicKey,
    unsupportedReason: pushUnsupportedReason(),
    busy,
    enable,
    disable,
  }
}
