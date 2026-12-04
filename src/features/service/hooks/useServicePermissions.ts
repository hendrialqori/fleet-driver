import { useSession } from "@/features/auth"

import { PERMISSION_APPROVE, PERMISSION_CREATE } from "../utils"

const NONE: readonly string[] = []

/** Driver yang login + hak akses Service dari `driver.permissions`. */
export function useServicePermissions() {
  const driver = useSession().driver
  const permissions = driver?.permissions ?? NONE
  const canApprove = permissions.includes(PERMISSION_APPROVE)
  return {
    me: driver ? { id: driver.id, permissions } : null,
    /** Tombol "Ajukan service". */
    canCreate: permissions.includes(PERMISSION_CREATE),
    /** Menu Approval (supervisor). */
    canApprove,
    /** Badge menu & tab "Perlu approve" (`GET /me`). */
    pendingApprovalCount: canApprove
      ? (driver?.pending_approval_count ?? 0)
      : 0,
  }
}
