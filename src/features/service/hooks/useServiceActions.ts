import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import { useAuth } from "@/features/auth"
import { queryKeys } from "@/shared/lib/queryKeys"
import type {
  ServiceCompletionBody,
  ServiceRequest,
  ServiceRequestBody,
} from "@/shared/types/api"

import {
  approveServiceRequest,
  completeServiceRequest,
  createServiceRequest,
  deleteServiceRequest,
  updateServiceRequest,
} from "../services/serviceApi"
import { isGoneOrForbidden } from "../utils"

/**
 * Aksi pengajuan service. Sukses: detail diisi dari respons (setQueryData)
 * dan daftar dimuat ulang. 403/404: pesan server ditampilkan apa adanya lalu
 * daftar & detail dimuat ulang. Error lain (422, jaringan) ditangani pemanggil.
 */
export function useServiceActions() {
  const driverId = useAuth()?.driver.id ?? 0
  const queryClient = useQueryClient()

  const refreshLists = () =>
    queryClient.invalidateQueries({
      queryKey: queryKeys.serviceRequestLists(driverId),
    })

  const onSaved = (request: ServiceRequest) => {
    queryClient.setQueryData(
      queryKeys.serviceRequest(driverId, request.id),
      request
    )
    void refreshLists()
  }

  const onError = (id: number | null) => (error: unknown) => {
    if (!isGoneOrForbidden(error)) return
    toast.error(error instanceof Error ? error.message : "Gagal")
    void refreshLists()
    if (id !== null) {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.serviceRequest(driverId, id),
      })
    }
  }

  const create = useMutation({
    mutationFn: createServiceRequest,
    onSuccess: onSaved,
    onError: onError(null),
  })

  const update = useMutation({
    mutationFn: ({ id, body }: { id: number; body: ServiceRequestBody }) =>
      updateServiceRequest(id, body),
    onSuccess: onSaved,
    onError: (error, { id }) => onError(id)(error),
  })

  const remove = useMutation({
    mutationFn: (id: number) => deleteServiceRequest(id),
    onSuccess: (_, id) => {
      queryClient.removeQueries({
        queryKey: queryKeys.serviceRequest(driverId, id),
      })
      void refreshLists()
    },
    onError: (error, id) => onError(id)(error),
  })

  const approve = useMutation({
    mutationFn: (id: number) => approveServiceRequest(id),
    onSuccess: onSaved,
    onError: (error, id) => onError(id)(error),
  })

  const complete = useMutation({
    mutationFn: ({ id, body }: { id: number; body: ServiceCompletionBody }) =>
      completeServiceRequest(id, body),
    onSuccess: onSaved,
    onError: (error, { id }) => onError(id)(error),
  })

  return { create, update, remove, approve, complete }
}
