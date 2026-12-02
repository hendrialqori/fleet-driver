import { useState } from "react"
import { useNavigate } from "react-router"
import { toast } from "sonner"

import type { ServiceRequest } from "@/shared/types/api"

import { FORM_FIELDS } from "../formValues"
import type { FieldErrors } from "../types"
import { errorMessage, isGoneOrForbidden, toFieldErrors } from "../utils"

/**
 * Hasil kirim form: 422 → pesan per field; 403/404 → kembali ke daftar
 * (pesan sudah ditampilkan useServiceActions); lainnya → toast.
 */
export function useServiceFormSubmit() {
  const navigate = useNavigate()
  const [serverErrors, setServerErrors] = useState<FieldErrors | null>(null)

  function onError(error: unknown) {
    const fields = toFieldErrors(error)
    if (fields) {
      setServerErrors(fields)
      const outsideForm = Object.keys(fields).some(
        (k) => !FORM_FIELDS.has(k.split(".")[0])
      )
      toast.error(
        outsideForm
          ? errorMessage(error, "Pengajuan belum bisa dikirim.")
          : "Periksa lagi isian yang ditandai."
      )
      return
    }
    // 403/404: pesan sudah ditampilkan & data dimuat ulang oleh hook.
    if (isGoneOrForbidden(error)) {
      void navigate("/service", { replace: true })
      return
    }
    toast.error(errorMessage(error, "Pengajuan belum bisa dikirim."))
  }

  function onSaved(request: ServiceRequest, message: string) {
    toast.success(message)
    void navigate(`/service/${request.id}`, { replace: true })
  }

  return { serverErrors, setServerErrors, onError, onSaved }
}
