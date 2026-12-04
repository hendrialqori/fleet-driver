import { Loader2Icon } from "lucide-react"
import { useState, type FormEvent } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { DrawerDescription, DrawerTitle } from "@/components/ui/drawer"
import type { ServiceRequest } from "@/shared/types/api"
import {
  dayKeyWIB,
  timeInputWIB,
  todayKeyWIB,
  type DateInput,
} from "@/shared/utils/datetime"

import { INPUT_CLASS } from "../constants"
import { useServiceActions } from "../hooks/useServiceActions"
import { errorMessage, isGoneOrForbidden, toFieldErrors } from "../utils"
import { FieldMessage } from "./FieldMessage"

/** "YYYY-MM-DD HH:MM" di WIB (format `returned_at`). */
const wibStamp = (value: DateInput) =>
  `${dayKeyWIB(value)} ${timeInputWIB(value)}`

/**
 * Isi jam pulang lalu selesaikan. Tanggal bisa berbeda dari tanggal service
 * (kendaraan menginap). Server menolak (422) bila sebelum jam pergi atau di
 * masa depan.
 */
export function CompleteServiceForm({
  request,
  onDone,
}: {
  request: ServiceRequest
  onDone: () => void
}) {
  const { complete } = useServiceActions()
  const [date, setDate] = useState(todayKeyWIB)
  const [time, setTime] = useState(() => timeInputWIB(new Date()))
  const [error, setError] = useState<string | undefined>()

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!date || !time) {
      setError("Isi tanggal dan jam pulang.")
      return
    }
    // Perkiraan di HP (format "YYYY-MM-DD HH:MM" WIB bisa dibandingkan
    // sebagai teks); keputusan akhir tetap dari server (422).
    const returnedAt = `${date} ${time}`
    if (request.departed_at && returnedAt < wibStamp(request.departed_at)) {
      setError("Jam pulang tidak boleh sebelum jam pergi.")
      return
    }
    if (returnedAt > wibStamp(new Date())) {
      setError("Jam pulang tidak boleh di masa depan.")
      return
    }
    setError(undefined)
    complete.mutate(
      { id: request.id, body: { returned_at: returnedAt } },
      {
        onSuccess: () => {
          toast.success("Service selesai")
          onDone()
        },
        onError: (err) => {
          const fields = toFieldErrors(err)
          if (fields) {
            setError(
              fields.returned_at ??
                fields.proof_photos ??
                errorMessage(err, "Jam pulang tidak valid.")
            )
          } else if (isGoneOrForbidden(err)) {
            onDone()
          } else {
            toast.error(errorMessage(err, "Belum bisa diselesaikan."))
          }
        },
      }
    )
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
        Isi jam pulang
      </DrawerTitle>
      <DrawerDescription className="pt-1 text-base text-pretty text-zinc-700">
        Tanggal bisa berbeda bila kendaraan menginap di bengkel. Setelah
        diselesaikan, pengajuan tidak bisa diubah lagi.
      </DrawerDescription>

      <div className="grid grid-cols-2 gap-3 pt-4">
        <div>
          <label
            htmlFor="returned-date"
            className="block pb-1.5 text-base text-zinc-800"
          >
            Tanggal
          </label>
          <input
            id="returned-date"
            type="date"
            min={request.service_date}
            max={todayKeyWIB()}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "returned-error" : undefined}
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <label
            htmlFor="returned-time"
            className="block pb-1.5 text-base text-zinc-800"
          >
            Jam pulang
          </label>
          <input
            id="returned-time"
            type="time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "returned-error" : undefined}
            className={INPUT_CLASS}
          />
        </div>
      </div>
      <FieldMessage id="returned-error" message={error} />

      <Button
        type="submit"
        className="mt-5 h-[50px] w-full rounded-xl text-base font-semibold"
        disabled={complete.isPending}
      >
        {complete.isPending && (
          <Loader2Icon className="size-5 animate-spin" aria-hidden />
        )}
        Selesaikan service
      </Button>
    </form>
  )
}
