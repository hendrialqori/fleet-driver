// Kontrak API driver (SPEC B.9). Jangan diduplikasi di tempat lain.

export type PhotoField =
  "odometer_start" | "odometer_end" | "fuel_from_zero" | "fuel_receipt"

export type DriverPosition = "driver" | "supervisor-driver"

export interface Driver {
  id: number
  username: string
  fullname: string
  photo_url: string | null
  /**
   * Jabatan, hanya untuk tampilan (label lewat `positionLabel()`). Hak akses
   * tetap dari `permissions`. Opsional: data login lama di HP belum
   * membawanya sampai `GET /me` dimuat.
   */
  position?: DriverPosition
  /**
   * Hak akses, mis. `service-requests:create` (semua driver) dan
   * `service-requests:approve` (supervisor). Opsional: data login lama di HP
   * belum membawanya sampai `GET /me` dimuat.
   */
  permissions?: string[]
  /**
   * Supervisor: jumlah pengajuan yang menunggu keputusannya (badge menu
   * Approval). Hanya dari `GET /me`.
   */
  pending_approval_count?: number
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

/** `rejected` final: hanya bisa dilihat dan dihapus pengaju. */
export type ServiceRequestStatus =
  "pending" | "approved" | "completed" | "rejected"

/** Jenis service dari `GET /service-types` dan di dalam objek pengajuan. */
export interface ServiceType {
  value: string
  label: string
}

/** `documentation` (saat pending) atau `proof` / bukti service (saat approved). */
export type ServicePhotoType = "documentation" | "proof"

export interface ServicePhoto {
  id: number
  type?: ServicePhotoType
  url: string // ukuran penuh (WebP)
  thumbnail_url: string // grid
  created_at: string // ISO 8601
}

export type DeciderRole = "supervisor" | "admin"

export interface ServiceRequest {
  id: number
  status: ServiceRequestStatus
  plate_number: string
  vehicle: { id: number; plate_number: string; brand_model: string } | null
  /** `null` bila akun driver sudah dihapus. */
  driver: { id: number; fullname: string; position?: DriverPosition } | null
  service_date: string // YYYY-MM-DD
  departed_at: string | null // ISO 8601
  returned_at: string | null // ISO 8601
  workshop_name: string | null
  complaint: string
  service_types: ServiceType[]
  approved_at: string | null // ISO 8601
  approver_name: string | null
  approver_role: DeciderRole | null
  rejected_at: string | null // ISO 8601
  rejection_reason: string | null
  rejector_name: string | null
  rejector_role: DeciderRole | null
  completed_at: string | null // ISO 8601
  created_at: string // ISO 8601
  updated_at: string // ISO 8601
  photo_counts: Record<ServicePhotoType, number>
  /** Hanya di detail & respons aksi (daftar cukup `photo_counts`). */
  photos?: Record<ServicePhotoType, ServicePhoto[]>
}

export interface ServiceRequestResponse {
  service_request: ServiceRequest
}

/** `POST /service-requests/{id}/photos` → 201. */
export interface ServicePhotoResponse {
  photo: ServicePhoto
}

export interface ServiceRejectionBody {
  reason: string // wajib, maks 300
}

export interface Paginated<T> {
  data: T[]
  current_page: number
  last_page: number
  per_page: number
  total: number
}

/**
 * Body `PUT /service-requests` (JSON, mengganti seluruh isi). `POST` memakai
 * field yang sama sebagai multipart + `documentation_photos[]`.
 */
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

// ---------------------------------------------------------------------------
// Notifikasi & Web Push

/**
 * Notifikasi tersimpan di server. `type` dikenal: `service_request_submitted`
 * (supervisor), `service_request_approved` dan `service_request_rejected`
 * (driver pengaju); type baru bisa muncul nanti → tampil dengan ikon umum.
 */
export interface DriverNotification {
  id: string
  type: string
  title: string
  description: string
  service_request_id: number | null
  read: boolean
  created_at: string // ISO 8601
}

/** `GET /notifications?page=` (20 per halaman, terbaru dulu). */
export interface NotificationsResponse extends Paginated<DriverNotification> {
  unread_count: number
}

export interface UnreadCountResponse {
  unread_count: number
}

/** `null` = push belum diatur di server: pengaturan push disembunyikan. */
export interface PushPublicKeyResponse {
  public_key: string | null
}

export interface PushTestResponse {
  sent: number
  failed: number
  expired: number
}
