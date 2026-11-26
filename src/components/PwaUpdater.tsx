import { useEffect } from "react"
import { toast } from "sonner"
import { useRegisterSW } from "virtual:pwa-register/react"

const UPDATE_CHECK_MS = 60 * 60 * 1000

/** Registrasi service worker + toast "Versi baru tersedia" (SPEC C.8). */
export function PwaUpdater() {
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      // Cek versi baru berkala selama aplikasi terbuka.
      if (registration) {
        setInterval(() => {
          if (navigator.onLine) void registration.update()
        }, UPDATE_CHECK_MS)
      }
    },
  })

  useEffect(() => {
    if (!needRefresh) return
    toast("Versi baru tersedia", {
      id: "pwa-update",
      duration: Infinity,
      action: {
        label: "Muat ulang",
        onClick: () => void updateServiceWorker(true),
      },
    })
  }, [needRefresh, updateServiceWorker])

  return null
}
