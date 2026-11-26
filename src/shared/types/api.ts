// Kontrak API driver (SPEC B.9). Jangan diduplikasi di tempat lain.

export type PhotoField =
  "odometer_start" | "odometer_end" | "fuel_from_zero" | "fuel_receipt"

export interface Driver {
  id: number
  username: string
  fullname: string
  photo_url: string | null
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
