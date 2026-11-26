import { useCallback, useSyncExternalStore } from "react"

// Prompt "Pasang aplikasi" (SPEC C.8). `beforeinstallprompt` bisa muncul
// sebelum React render, jadi ditangkap di level modul.

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>
}

const listeners = new Set<() => void>()
let deferred: BeforeInstallPromptEvent | null = null
let installed = false

function emit() {
  for (const listener of listeners) listener()
}

function isStandalone(): boolean {
  if (typeof window === "undefined") return false
  const nav = navigator as Navigator & { standalone?: boolean }
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    nav.standalone === true
  )
}

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault()
    deferred = event as BeforeInstallPromptEvent
    emit()
  })
  window.addEventListener("appinstalled", () => {
    deferred = null
    installed = true
    emit()
  })
}

const getCanInstall = () => deferred !== null && !installed && !isStandalone()

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useInstallPrompt() {
  const canInstall = useSyncExternalStore(subscribe, getCanInstall, () => false)

  const promptInstall = useCallback(async (): Promise<boolean> => {
    const event = deferred
    if (!event) return false
    await event.prompt()
    const choice = await event.userChoice
    // Event hanya bisa dipakai sekali.
    deferred = null
    if (choice.outcome === "accepted") installed = true
    emit()
    return choice.outcome === "accepted"
  }, [])

  return { canInstall, promptInstall, isStandalone: isStandalone() }
}
