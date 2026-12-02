import { useSession } from "@/features/auth"

import { PERMISSION_APPROVE, PERMISSION_CREATE } from "../utils"

const NONE: readonly string[] = []

/** Driver yang login + hak akses Service dari `driver.permissions`. */
export function useServicePermissions() {
  const driver = useSession().driver
  const permissions = driver?.permissions ?? NONE
  return {
    me: driver ? { id: driver.id, permissions } : null,
    /** Tombol "Ajukan service". */
    canCreate: permissions.includes(PERMISSION_CREATE),
    /** Tab "Perlu approve" (`?scope=approval`). */
    canApprove: permissions.includes(PERMISSION_APPROVE),
  }
}
