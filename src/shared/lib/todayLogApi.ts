import type { TodayLogResponse } from "@/shared/types/api"

import { api, ApiError } from "./api"

/**
 * Pastikan respons benar-benar `{ log }` dari server. Proxy/tunnel (mis.
 * halaman peringatan ngrok, captive portal Wi-Fi) bisa membalas HTML dengan
 * status 200; tanpa cek ini foto dianggap terkirim lalu dihapus dari antrean.
 */
export function parseTodayLogResponse(
  data: unknown,
  { requireLog = false } = {}
): TodayLogResponse {
  if (typeof data === "object" && data !== null && "log" in data) {
    const log = (data as { log: unknown }).log
    const valid =
      log === null
        ? !requireLog
        : typeof log === "object" &&
          typeof (log as { id?: unknown }).id === "number" &&
          typeof (log as { photos?: unknown }).photos === "object"
    if (valid) return data as TodayLogResponse
  }
  throw new ApiError("server", { message: "Respons server tidak dikenali." })
}

/** `GET /activity-logs/today`. Dipakai report (tampilan) dan antrean (cek log ada). */
export async function fetchTodayLog(): Promise<TodayLogResponse> {
  const res = await api.get<unknown>("/activity-logs/today")
  return parseTodayLogResponse(res.data)
}
