import { api } from "@/shared/lib/api"
import type { VehiclesResponse } from "@/shared/types/api"

/** `GET /vehicles` — array langsung (bukan `{ data }`), urut plate A–Z. */
export async function fetchVehicles(): Promise<VehiclesResponse> {
  const res = await api.get<VehiclesResponse>("/vehicles")
  return res.data
}
