import { useCallback, useSyncExternalStore } from "react"

import { useAuth } from "@/features/auth"
import { todayKeyWIB } from "@/shared/utils/datetime"

// Kendaraan terpilih sebelum log hari ini ada (SPEC C.3):
// localStorage `fleet.selectedPlate:{driverId}:{tanggalWIB}`.

const PREFIX = "fleet.selectedPlate:"
const listeners = new Set<() => void>()

const storageKey = (driverId: number, dayKey: string) =>
  `${PREFIX}${driverId}:${dayKey}`

function emit() {
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key.startsWith(PREFIX)) listener()
  }
  listeners.add(listener)
  window.addEventListener("storage", onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener("storage", onStorage)
  }
}

function read(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

/** Hapus pilihan kendaraan hari-hari sebelumnya. */
export function cleanupSelectedPlates(today = todayKeyWIB()) {
  try {
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const key = localStorage.key(i)
      if (key?.startsWith(PREFIX) && !key.endsWith(`:${today}`)) {
        localStorage.removeItem(key)
      }
    }
  } catch {
    // localStorage tidak tersedia: abaikan.
  }
}

export function getSelectedPlate(driverId: number, dayKey = todayKeyWIB()) {
  return read(storageKey(driverId, dayKey))
}

export function useSelectedVehicle() {
  const driverId = useAuth()?.driver.id ?? 0
  const dayKey = todayKeyWIB()
  const key = storageKey(driverId, dayKey)

  const plate = useSyncExternalStore(
    subscribe,
    () => read(key),
    () => null
  )

  const setPlate = useCallback(
    (next: string | null) => {
      if (next) localStorage.setItem(key, next)
      else localStorage.removeItem(key)
      emit()
    },
    [key]
  )

  return { plate, setPlate }
}
