import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import { useAuth } from "@/features/auth"
import { queryKeys } from "@/shared/lib/queryKeys"
import type {
  MeResponse,
  ServiceCompletionBody,
  ServiceRequest,
  ServiceRequestBody,
} from "@/shared/types/api"

import {
  approveServiceRequest,
  completeServiceRequest,
  createServiceRequest,
  deleteServiceRequest,
  rejectServiceRequest,
  updateServiceRequest,
  type UploadProgressHandler,
} from "../services/serviceApi"
import { isGoneOrForbidden } from "../utils"

interface CreateInput {
  body: ServiceRequestBody
  photos: readonly File[]
  onProgress?: UploadProgressHandler
}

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

  /**
   * Badge Approval (`pending_approval_count` dari `GET /me`): langsung
   * dikurangi setelah approve/tolak, lalu dicek ulang ke server.
   */
  const refreshApprovalCount = (decided: boolean) => {
    if (decided) {
      queryClient.setQueryData<MeResponse>(queryKeys.me, (data) => {
        const count = data?.driver.pending_approval_count
        return data && count !== undefined
          ? {
              driver: {
                ...data.driver,
                pending_approval_count: Math.max(0, count - 1),
              },
            }
          : data
      })
    }
    void queryClient.invalidateQueries({ queryKey: queryKeys.me })
  }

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

  /** Approve/tolak: 403 (mis. sudah diputuskan orang lain) → badge dicek ulang. */
  const onDecisionError = (id: number) => (error: unknown) => {
    onError(id)(error)
    if (isGoneOrForbidden(error)) refreshApprovalCount(false)
  }

  const create = useMutation({
    mutationFn: ({ body, photos, onProgress }: CreateInput) =>
      createServiceRequest(body, photos, onProgress),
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
    onSuccess: (request) => {
      onSaved(request)
      refreshApprovalCount(true)
    },
    onError: (error, id) => onDecisionError(id)(error),
  })

  const reject = useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string }) =>
      rejectServiceRequest(id, { reason }),
    onSuccess: (request) => {
      onSaved(request)
      refreshApprovalCount(true)
    },
    onError: (error, { id }) => onDecisionError(id)(error),
  })

  const complete = useMutation({
    mutationFn: ({ id, body }: { id: number; body: ServiceCompletionBody }) =>
      completeServiceRequest(id, body),
    onSuccess: onSaved,
    onError: (error, { id }) => onError(id)(error),
  })

  return { create, update, remove, approve, reject, complete }
}
