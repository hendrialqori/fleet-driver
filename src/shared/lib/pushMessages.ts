// Kontrak pesan Web Push, dipakai service worker (src/sw.ts) dan halaman.
// Modul ini ikut dibundel ke SW: jangan pakai window/document/React.

/** SW → semua tab: push baru diterima (badge & daftar dimuat ulang). */
export const PUSH_RECEIVED_MESSAGE = "push-received"

/** SW → tab yang difokuskan: buka halaman ini (notifikasi diketuk). */
export const NAVIGATE_MESSAGE = "navigate"

export interface PushPayload {
  title: string
  body: string
  /**
   * `service_request_submitted`, `service_request_approved`,
   * `service_request_rejected`, `test`, …
   */
  type: string
  service_request_id: number | null
  tag?: string
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}

/** Payload dari server (atau `notification.data`), dengan nilai cadangan. */
export function parsePushPayload(value: unknown): PushPayload {
  const v = isRecord(value) ? value : {}
  const id = v.service_request_id
  return {
    title: typeof v.title === "string" && v.title ? v.title : "Notifikasi baru",
    body: typeof v.body === "string" ? v.body : "",
    type: typeof v.type === "string" ? v.type : "unknown",
    service_request_id:
      typeof id === "number" && Number.isInteger(id) && id > 0 ? id : null,
    tag: typeof v.tag === "string" && v.tag ? v.tag : undefined,
  }
}

/** Detail pengajuan service, atau halaman Notifikasi bila tanpa id. */
export function notificationTargetPath(
  serviceRequestId: number | null
): string {
  return serviceRequestId === null
    ? "/notifikasi"
    : `/service/${serviceRequestId}`
}
