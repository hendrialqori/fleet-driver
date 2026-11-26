import { api } from "@/shared/lib/api"
import type {
  LoginRequest,
  LoginResponse,
  MeResponse,
} from "@/shared/types/api"

export async function login(body: LoginRequest): Promise<LoginResponse> {
  const res = await api.post<LoginResponse>("/login", body)
  return res.data
}

export async function fetchMe(): Promise<MeResponse> {
  const res = await api.get<MeResponse>("/me")
  return res.data
}
