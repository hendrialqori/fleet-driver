import type { ServiceRequest, ServiceRequestBody } from "@/shared/types/api"
import { timeInputWIB } from "@/shared/utils/datetime"

import type { ServiceFormValues } from "./types"

/** Field yang ada di form (untuk memisahkan pesan 422 di luar form). */
export const FORM_FIELDS = new Set([
  "plate_number",
  "service_date",
  "departure_time",
  "workshop_name",
  "complaint",
  "service_types",
])

/** Isi form → body `POST` / `PUT /service-requests`. */
export function toBody(values: ServiceFormValues): ServiceRequestBody {
  // PUT mengganti seluruh isi: selalu kirim semua field (opsional → null/[]).
  return {
    plate_number: values.plate ?? "",
    service_date: values.serviceDate,
    departure_time: values.departureTime || null,
    workshop_name: values.workshopName.trim() || null,
    complaint: values.complaint.trim(),
    service_types: values.serviceTypes,
  }
}

/** Pengajuan → isi awal form ubah. */
export function fromRequest(request: ServiceRequest): ServiceFormValues {
  return {
    plate: request.plate_number,
    serviceDate: request.service_date,
    departureTime: request.departed_at ? timeInputWIB(request.departed_at) : "",
    workshopName: request.workshop_name ?? "",
    complaint: request.complaint,
    serviceTypes: request.service_types.map((t) => t.value),
  }
}
