export { useServicePermissions } from "./hooks/useServicePermissions"

/**
 * Halaman Service & Approval dimuat terpisah (code splitting), satu chunk
 * untuk semua.
 */
export const loadServicePages = () => import("./servicePages")
