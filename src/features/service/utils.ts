import { isApiError } from "@/shared/lib/api"
import type {
  DeciderRole,
  ServicePhotoType,
  ServiceRequest,
  ServiceRequestStatus,
} from "@/shared/types/api"
import {
  dayKeyDaysAgoWIB,
  dayKeyWIB,
  dayKeyToDate,
  formatDayMonth,
  formatMonthYear,
  formatShortDate,
  formatTime,
  monthKeyWIB,
  todayKeyWIB,
} from "@/shared/utils/datetime"

import type { FieldErrors, ServiceAbilities } from "./types"

export const PERMISSION_CREATE = "service-requests:create"
export const PERMISSION_APPROVE = "service-requests:approve"

/** Pengajuan supervisor driver hanya diputuskan admin (dari admin app). */
export const isSupervisorRequest = (request: ServiceRequest) =>
  request.driver?.position === "supervisor-driver"

/** Jumlah foto di server per jenis (detail: `photos`; daftar: `photo_counts`). */
export function photoCount(
  request: ServiceRequest,
  type: ServicePhotoType
): number {
  return request.photos?.[type].length ?? request.photo_counts[type]
}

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
  const supervisor = me?.permissions.includes(PERMISSION_APPROVE) ?? false
  const { status } = request
  const pending = status === "pending"
  const approved = status === "approved"
  const rejected = status === "rejected"
  const decide =
    supervisor && !owner && !isSupervisorRequest(request) && pending
  return {
    owner,
    update: owner && pending,
    delete: owner && (pending || rejected),
    approve: decide,
    reject: decide,
    editDocumentation: owner && pending,
    editProof: owner && approved,
    complete: owner && approved,
    completeReady: owner && approved && photoCount(request, "proof") > 0,
    downloadPdf: status === "completed" && (owner || supervisor),
  }
}

export const STATUS_LABEL: Record<ServiceRequestStatus, string> = {
  pending: "Belum di-approve",
  approved: "Disetujui",
  completed: "Selesai",
  rejected: "Ditolak",
}

export const ROLE_LABEL: Record<DeciderRole, string> = {
  supervisor: "Supervisor",
  admin: "Admin",
}

/** Waktu keputusan (approve / tolak) untuk riwayat Approval. */
export const decidedAt = (request: ServiceRequest) =>
  request.approved_at ?? request.rejected_at

export interface MonthGroup {
  key: string // YYYY-MM
  label: string // "November 2026"
  items: ServiceRequest[]
}

/** Riwayat per bulan keputusan (urutan server: keputusan terbaru dulu). */
export function groupByDecisionMonth(
  requests: readonly ServiceRequest[]
): MonthGroup[] {
  const groups: MonthGroup[] = []
  for (const request of requests) {
    const at = decidedAt(request) ?? request.updated_at
    const key = monthKeyWIB(at)
    let group = groups.find((g) => g.key === key)
    if (!group) {
      group = { key, label: formatMonthYear(at), items: [] }
      groups.push(group)
    }
    group.items.push(request)
  }
  return groups
}

/** Waktu diajukan di kartu Approval: "08.40", "Kemarin", atau "24 Nov". */
export function formatSubmittedAt(iso: string): string {
  const day = dayKeyWIB(iso)
  if (day === todayKeyWIB()) return formatTime(iso)
  if (day === dayKeyDaysAgoWIB(1)) return "Kemarin"
  return formatDayMonth(iso)
}

/** Inisial avatar: "Amirudin" → "A". */
export const initialOf = (name: string | undefined) =>
  name?.trim().charAt(0).toUpperCase() || "?"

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
