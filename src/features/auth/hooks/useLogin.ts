import { useMutation } from "@tanstack/react-query"

import type { ApiError } from "@/shared/lib/api"
import { queryClient } from "@/shared/lib/queryClient"
import type { LoginRequest, LoginResponse } from "@/shared/types/api"

import { login } from "../services/authApi"
import { saveLogin } from "../services/tokenStorage"
import { meQueryKey } from "./useSession"

type LoginHandler = (res: LoginResponse) => void
const loginHandlers = new Set<LoginHandler>()

/** Fitur lain bisa bereaksi setelah login sukses (mis. bersihkan antrean driver lain). */
export function onLogin(handler: LoginHandler): () => void {
  loginHandlers.add(handler)
  return () => loginHandlers.delete(handler)
}

export function useLogin() {
  return useMutation<LoginResponse, ApiError, LoginRequest>({
    mutationFn: login,
    onSuccess: (res) => {
      queryClient.clear()
      saveLogin(res)
      queryClient.setQueryData(meQueryKey, { driver: res.driver })
      for (const handler of loginHandlers) handler(res)
    },
  })
}
