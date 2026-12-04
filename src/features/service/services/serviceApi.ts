import { isAxiosError } from "axios"

import { api, ApiError, isApiError } from "@/shared/lib/api"
import type {
  Paginated,
  ServiceCompletionBody,
  ServicePhoto,
  ServicePhotoResponse,
  ServicePhotoType,
  ServiceRejectionBody,
  ServiceRequest,
  ServiceRequestBody,
  ServiceRequestResponse,
  ServiceType,
} from "@/shared/types/api"

import type { ServiceListScope } from "../types"

// Endpoint pengajuan service (docs/SPEC.md B.10). Semua lewat instance axios
// (token driver, normalisasi ApiError, 401 → login).

/** Persen upload (0–100, dibulatkan) dari progres axios. */
export type UploadProgressHandler = (percent: number) => void

function toUploadProgress(onProgress?: UploadProgressHandler) {
  if (!onProgress) return undefined
  return (event: { loaded: number; total?: number }) => {
    if (event.total) {
      onProgress(Math.min(100, Math.round((event.loaded / event.total) * 100)))
    }
  }
}

export async function fetchServiceRequests(
  scope: ServiceListScope,
  page: number
): Promise<Paginated<ServiceRequest>> {
  const res = await api.get<Paginated<ServiceRequest>>("/service-requests", {
    params: scope === "mine" ? { page } : { scope, page },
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

/**
 * `POST /service-requests` (multipart): foto dokumentasi ikut dalam request
 * yang sama agar supervisor yang menerima notifikasi langsung melihatnya.
 * Array dikirim per item (`service_types[]`, `documentation_photos[]`).
 */
export async function createServiceRequest(
  body: ServiceRequestBody,
  photos: readonly File[],
  onProgress?: UploadProgressHandler
): Promise<ServiceRequest> {
  const form = new FormData()
  form.append("plate_number", body.plate_number)
  form.append("service_date", body.service_date)
  if (body.departure_time) form.append("departure_time", body.departure_time)
  if (body.workshop_name) form.append("workshop_name", body.workshop_name)
  form.append("complaint", body.complaint)
  for (const type of body.service_types) form.append("service_types[]", type)
  for (const photo of photos) {
    form.append("documentation_photos[]", photo, photo.name)
  }
  // Content-Type tidak diset: browser mengisi boundary multipart.
  const res = await api.post<ServiceRequestResponse>(
    "/service-requests",
    form,
    {
      onUploadProgress:
        photos.length > 0 ? toUploadProgress(onProgress) : undefined,
    }
  )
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

export async function rejectServiceRequest(
  id: number,
  body: ServiceRejectionBody
): Promise<ServiceRequest> {
  const res = await api.post<ServiceRequestResponse>(
    `/service-requests/${id}/rejection`,
    body
  )
  return res.data.service_request
}

/** Satu foto per request (`type` + `photo`) → 201 `{ photo }`. */
export async function uploadServicePhoto(
  id: number,
  type: ServicePhotoType,
  photo: File,
  onProgress?: UploadProgressHandler
): Promise<ServicePhoto> {
  const form = new FormData()
  form.append("type", type)
  form.append("photo", photo, photo.name)
  const res = await api.post<ServicePhotoResponse>(
    `/service-requests/${id}/photos`,
    form,
    { onUploadProgress: toUploadProgress(onProgress) }
  )
  return res.data.photo
}

export async function deleteServicePhoto(
  id: number,
  photoId: number
): Promise<void> {
  await api.delete(`/service-requests/${id}/photos/${photoId}`)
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
