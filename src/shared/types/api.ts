// Kontrak API driver (SPEC B.9). Jangan diduplikasi di tempat lain.

export type PhotoField =
  "odometer_start" | "odometer_end" | "fuel_from_zero" | "fuel_receipt"

export interface Driver {
  id: number
  username: string
  fullname: string
  photo_url: string | null
  /**
   * Hak akses, mis. `service-requests:create` (semua driver) dan
   * `service-requests:approve` (supervisor). Opsional: data login lama di HP
   * belum membawanya sampai `GET /me` dimuat.
   */
  permissions?: string[]
}

export interface LoginRequest {
  username: string
  password: string
}

export interface LoginResponse {
  token: string
  token_type: "Bearer"
  expires_in: number // detik
  driver: Driver
}

export interface MeResponse {
  driver: Driver
}

export interface Vehicle {
  id: number
  plate_number: string
  brand_model: string
  location: { id: number; name: string } | null
  photo_url: string | null
}

export type VehiclesResponse = Vehicle[]

export interface TodayLog {
  id: number
  plate_number: string | null
  refueled: boolean
  photos: Record<PhotoField, string | null>
  fuel_receipt_uploaded_at: string | null // ISO 8601
  created_at: string // ISO 8601, upload pertama hari ini
  updated_at: string // ISO 8601, perubahan terakhir
}

export interface TodayLogResponse {
  log: TodayLog | null // POST selalu mengembalikan log (tidak null)
}

export interface ValidationErrorBody {
  message: string
  errors: Record<string, string[]>
}

// ---------------------------------------------------------------------------
// Service (pengajuan service kendaraan)

export type ServiceRequestStatus = "pending" | "approved" | "completed"

/** Jenis service dari `GET /service-types` dan di dalam objek pengajuan. */
export interface ServiceType {
  value: string
  label: string
}

export interface ServiceRequest {
  id: number
  status: ServiceRequestStatus
  plate_number: string
  vehicle: { id: number; plate_number: string; brand_model: string } | null
  driver: { id: number; fullname: string } | null
  service_date: string // YYYY-MM-DD
  departed_at: string | null // ISO 8601
  returned_at: string | null // ISO 8601
  workshop_name: string | null
  complaint: string
  service_types: ServiceType[]
  approved_at: string | null // ISO 8601
  approver_name: string | null
  approver_role: "supervisor" | "admin" | null
  completed_at: string | null // ISO 8601
  created_at: string // ISO 8601
  updated_at: string // ISO 8601
}

export interface ServiceRequestResponse {
  service_request: ServiceRequest
}

export interface Paginated<T> {
  data: T[]
  current_page: number
  last_page: number
  per_page: number
  total: number
}

/** Body `POST` / `PUT /service-requests` (PUT mengganti seluruh isi). */
export interface ServiceRequestBody {
  plate_number: string
  service_date: string // YYYY-MM-DD
  departure_time: string | null // HH:MM
  workshop_name: string | null
  complaint: string
  service_types: string[] // value
}

export interface ServiceCompletionBody {
  returned_at: string // "YYYY-MM-DD HH:MM" WIB
}
