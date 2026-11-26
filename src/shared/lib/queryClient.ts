import { QueryClient } from "@tanstack/react-query"

import { isApiError } from "./api"

const MAX_RETRIES = 2

/** Hanya error network/5xx yang dicoba ulang (maks 2x). 401/422/413 tidak. */
function shouldRetry(failureCount: number, error: unknown): boolean {
  if (failureCount >= MAX_RETRIES) return false
  return isApiError(error) ? error.retryable : false
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      networkMode: "offlineFirst",
      retry: shouldRetry,
      refetchOnWindowFocus: true,
    },
    mutations: {
      networkMode: "offlineFirst",
      retry: false,
    },
  },
})
