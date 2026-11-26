import { api } from "@/shared/lib/api"
import type { TodayLogResponse } from "@/shared/types/api"

export async function fetchTodayLog(): Promise<TodayLogResponse> {
  const res = await api.get<TodayLogResponse>("/activity-logs/today")
  return res.data
}
