import { isApiError } from "@/shared/lib/api"
import type { ServiceRequest, ServiceRequestStatus } from "@/shared/types/api"
import {
  dayKeyWIB,
  dayKeyToDate,
  formatDayMonth,
  formatShortDate,
  formatTime,
} from "@/shared/utils/datetime"

import type { FieldErrors, ServiceAbilities } from "./types"

export const PERMISSION_CREATE = "service-requests:create"
export const PERMISSION_APPROVE = "service-requests:approve"

/**
 * Hak akses pada satu pengajuan dari permission driver + status + pemilik
 * (respons pengajuan tidak membawa flag hak akses). Server tetap memeriksa
 * aturan yang sama dan membalas 403 + pesan bila tidak boleh.
 */
export function serviceAbilities(
  request: ServiceRequest,
  me: { id: number; permissions: readonly string[] } | null
): ServiceAbilities {
  const owner = me !== null && request.driver?.id === me.id
  const pending = request.status === "pending"
  const approved = request.status === "approved"
  return {
    update: owner && pending,
    delete: owner && pending,
    approve:
      !owner &&
      pending &&
      (me?.permissions.includes(PERMISSION_APPROVE) ?? false),
    complete: owner && approved,
    downloadPdf:
      request.status === "completed" &&
      (owner || (me?.permissions.includes(PERMISSION_APPROVE) ?? false)),
  }
}

export const STATUS_LABEL: Record<ServiceRequestStatus, string> = {
  pending: "Belum di-approve",
  approved: "Disetujui",
  completed: "Selesai",
}

export const APPROVER_ROLE_LABEL = {
  supervisor: "Supervisor",
  admin: "Admin",
} as const

/** "Senin, 1 Des 2026" dari `service_date`. */
export const formatServiceDate = (request: ServiceRequest) =>
  formatShortDate(dayKeyToDate(request.service_date))

/** "24 Nov, 09.12" */
export const formatDayMonthTime = (iso: string) =>
  `${formatDayMonth(iso)}, ${formatTime(iso)}`

/**
 * Jam pulang: cukup jam bila hari yang sama dengan tanggal service; bila
 * menginap di bengkel, sertakan tanggal ("2 Des, 14.15").
 */
export function formatReturnedAt(request: ServiceRequest): string | null {
  if (!request.returned_at) return null
  return dayKeyWIB(request.returned_at) === request.service_date
    ? formatTime(request.returned_at)
    : formatDayMonthTime(request.returned_at)
}

/**
 * Pesan 422 → per field. `service_types.2` ikut
 * dipetakan ke field induk (pesan pertama yang menang).
 */
export function toFieldErrors(error: unknown): FieldErrors | null {
  if (!isApiError(error) || error.kind !== "validation") return null
  const result: FieldErrors = {}
  for (const [key, messages] of Object.entries(error.fieldErrors)) {
    const message = messages[0]
    if (!message) continue
    result[key] ??= message
    const parent = key.split(".")[0]
    result[parent] ??= message
  }
  return result
}

/** 403 / 404: pesan server ditampilkan apa adanya lalu data dimuat ulang. */
export function isGoneOrForbidden(error: unknown): boolean {
  return (
    isApiError(error) &&
    error.kind === "server" &&
    (error.status === 403 || error.status === 404)
  )
}

export function errorMessage(error: unknown, fallback: string): string {
  return isApiError(error) ? error.message : fallback
}
