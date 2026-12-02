import { isAxiosError } from "axios"

import { api, ApiError, isApiError } from "@/shared/lib/api"
import type {
  Paginated,
  ServiceCompletionBody,
  ServiceRequest,
  ServiceRequestBody,
  ServiceRequestResponse,
  ServiceType,
} from "@/shared/types/api"

import type { ServiceListScope } from "../types"

// Endpoint pengajuan service (docs/SPEC.md C.11). Semua lewat instance axios
// (token driver, normalisasi ApiError, 401 → login).

export async function fetchServiceRequests(
  scope: ServiceListScope,
  page: number
): Promise<Paginated<ServiceRequest>> {
  const res = await api.get<Paginated<ServiceRequest>>("/service-requests", {
    params: scope === "approval" ? { scope, page } : { page },
  })
  return res.data
}

export async function fetchServiceRequest(id: number): Promise<ServiceRequest> {
  const res = await api.get<ServiceRequestResponse>(`/service-requests/${id}`)
  return res.data.service_request
}

export async function fetchServiceTypes(): Promise<ServiceType[]> {
  const res = await api.get<ServiceType[]>("/service-types")
  return res.data
}

export async function createServiceRequest(
  body: ServiceRequestBody
): Promise<ServiceRequest> {
  const res = await api.post<ServiceRequestResponse>("/service-requests", body)
  return res.data.service_request
}

export async function updateServiceRequest(
  id: number,
  body: ServiceRequestBody
): Promise<ServiceRequest> {
  const res = await api.put<ServiceRequestResponse>(
    `/service-requests/${id}`,
    body
  )
  return res.data.service_request
}

export async function deleteServiceRequest(id: number): Promise<void> {
  await api.delete(`/service-requests/${id}`)
}

export async function approveServiceRequest(
  id: number
): Promise<ServiceRequest> {
  const res = await api.post<ServiceRequestResponse>(
    `/service-requests/${id}/approval`
  )
  return res.data.service_request
}

export async function completeServiceRequest(
  id: number,
  body: ServiceCompletionBody
): Promise<ServiceRequest> {
  const res = await api.post<ServiceRequestResponse>(
    `/service-requests/${id}/completion`,
    body
  )
  return res.data.service_request
}

/** Nama file dari `Content-Disposition` (`filename*=UTF-8''…` atau `filename="…"`). */
export function fileNameFromDisposition(header: unknown): string | null {
  if (typeof header !== "string") return null
  const encoded = /filename\*=(?:UTF-8'')?([^;]+)/i.exec(header)?.[1]
  if (encoded) {
    try {
      return decodeURIComponent(encoded.trim().replace(/^"|"$/g, ""))
    } catch {
      // abaikan, coba filename biasa
    }
  }
  return /filename="?([^";]+)"?/i.exec(header)?.[1]?.trim() ?? null
}

/**
 * Body error saat `responseType: "blob"` juga Blob: baca ulang `{ message }`
 * agar pesan server (mis. 403) tampil apa adanya.
 */
async function withBlobErrorMessage(error: unknown): Promise<unknown> {
  if (!isApiError(error) || !isAxiosError(error.cause)) return error
  const data: unknown = error.cause.response?.data
  if (!(data instanceof Blob)) return error
  try {
    const body: unknown = JSON.parse(await data.text())
    const message =
      typeof body === "object" && body !== null && "message" in body
        ? body.message
        : null
    if (typeof message === "string" && message) {
      return new ApiError(error.kind, {
        message,
        status: error.status,
        cause: error.cause,
      })
    }
  } catch {
    // bukan JSON
  }
  return error
}

export interface ServicePdf {
  blob: Blob
  fileName: string
}

/** `GET /service-requests/{id}/pdf` (hanya pengajuan `completed`). */
export async function fetchServicePdf(id: number): Promise<ServicePdf> {
  try {
    const res = await api.get<Blob>(`/service-requests/${id}/pdf`, {
      responseType: "blob",
      headers: { Accept: "application/pdf, application/json" },
    })
    const fileName =
      fileNameFromDisposition(res.headers["content-disposition"]) ??
      `pengajuan-service-${id}.pdf`
    return { blob: res.data, fileName }
  } catch (error) {
    throw await withBlobErrorMessage(error)
  }
}
