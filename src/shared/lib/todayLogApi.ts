import type { TodayLogResponse } from "@/shared/types/api"

import { api } from "./api"

/** `GET /activity-logs/today`. Dipakai report (tampilan) dan antrean (cek log ada). */
export async function fetchTodayLog(): Promise<TodayLogResponse> {
  const res = await api.get<TodayLogResponse>("/activity-logs/today")
  return res.data
}
