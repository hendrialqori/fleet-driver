import { useMutation } from "@tanstack/react-query"
import { toast } from "sonner"

import { shareOrSaveFile } from "@/shared/utils/shareOrSaveFile"

import { fetchServicePdf } from "../services/serviceApi"
import { errorMessage } from "../utils"

/**
 * "Unduh PDF" pengajuan selesai: ambil PDF (token driver), lalu bagikan lewat
 * menu share HP atau unduh. Error → toast dengan pesan server (mis. 403).
 */
export function useServicePdf() {
  const mutation = useMutation({
    mutationFn: async (id: number) => {
      const { blob, fileName } = await fetchServicePdf(id)
      return shareOrSaveFile(blob, fileName, "application/pdf")
    },
    onError: (error) => {
      toast.error(errorMessage(error, "Gagal mengunduh PDF."))
    },
  })

  return {
    download: (id: number) => {
      if (!mutation.isPending) mutation.mutate(id)
    },
    pending: mutation.isPending,
  }
}
