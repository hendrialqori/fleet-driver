import { Loader2Icon } from "lucide-react"
import { useState, type FormEvent } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { DrawerDescription, DrawerTitle } from "@/components/ui/drawer"
import type { ServiceRequest } from "@/shared/types/api"

import { INPUT_CLASS, MAX_REJECTION_REASON } from "../constants"
import { errorMessage, isGoneOrForbidden, toFieldErrors } from "../utils"
import { FieldMessage } from "./FieldMessage"

interface SubmitHandlers {
  onSuccess: () => void
  onError: (error: unknown) => void
}

/**
 * Alasan penolakan (wajib, maks 300). Penolakan final: pengaju hanya bisa
 * melihat alasan dan menghapus pengajuannya.
 */
export function RejectServiceForm({
  request,
  pending,
  onSubmit,
  onDone,
}: {
  request: ServiceRequest
  pending: boolean
  onSubmit: (reason: string, handlers: SubmitHandlers) => void
  onDone: () => void
}) {
  const [reason, setReason] = useState("")
  const [error, setError] = useState<string | undefined>()

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (pending) return
    const trimmed = reason.trim()
    if (!trimmed) {
      setError("Tulis alasan penolakan.")
      return
    }
    setError(undefined)
    onSubmit(trimmed, {
      onSuccess: () => {
        toast.success("Pengajuan ditolak")
        onDone()
      },
      onError: (err) => {
        const fields = toFieldErrors(err)
        if (fields) {
          setError(fields.reason ?? errorMessage(err, "Alasan tidak valid."))
        } else if (isGoneOrForbidden(err)) {
          // Pesan server sudah tampil & detail dimuat ulang.
          onDone()
        } else {
          toast.error(errorMessage(err, "Pengajuan belum bisa ditolak."))
        }
      },
    })
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="flex flex-col px-5 pb-[calc(1rem+env(safe-area-inset-bottom))]"
    >
      <div
        className="mx-auto mt-3 h-1 w-10 rounded-full bg-zinc-300"
        aria-hidden
      />
      <DrawerTitle className="pt-5 font-sans text-xl font-bold text-zinc-900">
        Tolak pengajuan
      </DrawerTitle>
      <DrawerDescription className="sr-only">
        Pengajuan service {request.plate_number}
        {request.driver ? ` dari ${request.driver.fullname}` : ""} akan ditolak
        dan tidak bisa diubah lagi.
      </DrawerDescription>

      <label
        htmlFor="reject-reason"
        className="block pt-4 pb-1.5 text-base font-medium text-zinc-800"
      >
        Alasan
      </label>
      <textarea
        id="reject-reason"
        rows={4}
        required
        maxLength={MAX_REJECTION_REASON}
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={
          error
            ? "reject-reason-error reject-reason-count"
            : "reject-reason-count"
        }
        className={`${INPUT_CLASS} h-auto min-h-28 resize-none py-3 leading-relaxed`}
      />
      <div className="flex items-start justify-between gap-3">
        <FieldMessage id="reject-reason-error" message={error} />
        <p
          id="reject-reason-count"
          className="ml-auto shrink-0 pt-1.5 text-sm text-zinc-600"
        >
          {reason.length}/{MAX_REJECTION_REASON}
        </p>
      </div>

      <div className="flex gap-3 pt-5">
        <Button
          type="button"
          variant="ghost"
          className="h-[50px] flex-1 rounded-xl bg-zinc-100 text-base font-semibold active:bg-zinc-200"
          disabled={pending}
          onClick={onDone}
        >
          Batal
        </Button>
        <Button
          type="submit"
          className="h-[50px] flex-[2] rounded-xl text-base font-semibold"
          disabled={pending}
        >
          {pending && (
            <Loader2Icon className="size-5 animate-spin" aria-hidden />
          )}
          Tolak pengajuan
        </Button>
      </div>
    </form>
  )
}
