import { useSyncExternalStore } from "react"

import {
  getStoredAuth,
  isAuthValid,
  subscribeAuth,
  type StoredAuth,
} from "../services/tokenStorage"

/** Auth yang masih berlaku (token belum kedaluwarsa), atau `null`. */
export function useAuth(): StoredAuth | null {
  const auth = useSyncExternalStore(subscribeAuth, getStoredAuth, () => null)
  return isAuthValid(auth) ? auth : null
}
