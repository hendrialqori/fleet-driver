import axios, { AxiosHeaders, isAxiosError } from "axios"

import { reportNetworkFailure, reportNetworkSuccess } from "./networkStatus"

// Klien HTTP tunggal (SPEC A.4). `shared/` tidak boleh mengimpor dari `features/`,
// jadi sumber token dan penanganan 401 didaftarkan oleh fitur auth lewat
// `configureApiAuth()` saat aplikasi start.

export type ApiErrorKind =
  "network" | "unauthorized" | "validation" | "too_large" | "server"

const DEFAULT_MESSAGES: Record<ApiErrorKind, string> = {
  network: "Tidak ada koneksi. Periksa sinyal lalu coba lagi.",
  unauthorized: "Sesi berakhir. Silakan masuk lagi.",
  validation: "Data tidak valid.",
  too_large: "Foto terlalu besar",
  server: "Terjadi gangguan di server. Coba lagi nanti.",
}

export class ApiError extends Error {
  readonly kind: ApiErrorKind
  readonly status?: number
  readonly fieldErrors: Record<string, string[]>

  constructor(
    kind: ApiErrorKind,
    options: {
      message?: string
      status?: number
      fieldErrors?: Record<string, string[]>
      cause?: unknown
    } = {}
  ) {
    super(options.message ?? DEFAULT_MESSAGES[kind], { cause: options.cause })
    this.name = "ApiError"
    this.kind = kind
    this.status = options.status
    this.fieldErrors = options.fieldErrors ?? {}
  }

  /** Network/5xx boleh dicoba ulang otomatis (403/404 tidak). */
  get retryable(): boolean {
    if (this.kind === "network") return true
    return (
      this.kind === "server" &&
      (this.status === undefined || this.status >= 500)
    )
  }

  /** Pesan pertama untuk field tertentu (422), bila ada. */
  fieldError(field: string): string | undefined {
    return this.fieldErrors[field]?.[0]
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError
}

// ---------------------------------------------------------------------------
// Konfigurasi auth (diisi oleh features/auth)

interface ApiAuthConfig {
  /** Token yang masih berlaku, atau `null`. */
  getToken: () => string | null
  /** Dipanggil pada 401: hapus token + cache, ke /login. Antrean tidak dihapus. */
  onUnauthorized: () => void
}

let authConfig: ApiAuthConfig = {
  getToken: () => null,
  onUnauthorized: () => {},
}

export function configureApiAuth(config: ApiAuthConfig) {
  authConfig = config
}

// ---------------------------------------------------------------------------
// Normalisasi error

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}

function readMessage(data: unknown): string | undefined {
  if (isRecord(data) && typeof data.message === "string" && data.message) {
    return data.message
  }
  return undefined
}

function readFieldErrors(data: unknown): Record<string, string[]> {
  if (!isRecord(data) || !isRecord(data.errors)) return {}
  const result: Record<string, string[]> = {}
  for (const [field, messages] of Object.entries(data.errors)) {
    if (Array.isArray(messages)) {
      result[field] = messages.filter((m): m is string => typeof m === "string")
    } else if (typeof messages === "string") {
      result[field] = [messages]
    }
  }
  return result
}

export function toApiError(error: unknown): ApiError {
  if (isApiError(error)) return error

  if (!isAxiosError(error) || !error.response) {
    // Tidak ada respons: offline, timeout, DNS, CORS, dibatalkan.
    return new ApiError("network", { cause: error })
  }

  const { status, data } = error.response

  if (status === 401) {
    return new ApiError("unauthorized", { status, cause: error })
  }
  if (status === 413) {
    return new ApiError("too_large", { status, cause: error })
  }
  if (status === 422) {
    const fieldErrors = readFieldErrors(data)
    const firstFieldMessage = Object.values(fieldErrors).find(
      (m) => m.length > 0
    )?.[0]
    return new ApiError("validation", {
      status,
      fieldErrors,
      message: firstFieldMessage ?? readMessage(data),
      cause: error,
    })
  }
  // 5xx dan status lain yang tidak diharapkan.
  return new ApiError("server", {
    status,
    message: status >= 500 ? undefined : readMessage(data),
    cause: error,
  })
}

// ---------------------------------------------------------------------------
// Instance

// Dev lewat ngrok gratis (VITE_USE_NGROK=true): tanpa header ini
// ngrok membalas request API — terutama dari service worker yang tidak
// membawa cookie ngrok — dengan halaman peringatan HTML.
const tunnelHeaders: Record<string, string> =
  import.meta.env.VITE_USE_NGROK === "true"
    ? { "ngrok-skip-browser-warning": "1" }
    : {}

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  headers: { Accept: "application/json", ...tunnelHeaders },
  withCredentials: false,
  timeout: 60_000,
})

/**
 * Request ke API driver (path relatif / di bawah baseURL), bukan mis. file
 * foto di origin lain. Hanya request API yang membawa token dan memengaruhi
 * status koneksi (CORS gagal saat unduh foto bukan berarti offline).
 */
function isApiRequest(config: { url?: string; baseURL?: string }): boolean {
  const url = config.url ?? ""
  if (!/^[a-z][a-z\d+.-]*:/i.test(url)) return true
  return Boolean(config.baseURL) && url.startsWith(config.baseURL ?? "")
}

api.interceptors.request.use((config) => {
  const token = isApiRequest(config) ? authConfig.getToken() : null
  if (token) {
    const headers = AxiosHeaders.from(config.headers)
    headers.set("Authorization", `Bearer ${token}`)
    config.headers = headers
  }
  // Content-Type sengaja tidak diset: untuk FormData browser mengisi boundary.
  return config
})

api.interceptors.response.use(
  (response) => {
    if (isApiRequest(response.config)) reportNetworkSuccess()
    return response
  },
  (error: unknown) => {
    const apiError = toApiError(error)
    if (isAxiosError(error) && error.config && !isApiRequest(error.config)) {
      return Promise.reject(apiError)
    }
    if (apiError.kind === "network") {
      reportNetworkFailure()
    } else {
      reportNetworkSuccess()
    }
    if (apiError.kind === "unauthorized") {
      authConfig.onUnauthorized()
    }
    return Promise.reject(apiError)
  }
)
