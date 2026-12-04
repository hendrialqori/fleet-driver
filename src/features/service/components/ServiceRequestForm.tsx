import { Loader2Icon, SendIcon } from "lucide-react"
import { useState, type FormEvent, type ReactNode } from "react"

import { Button } from "@/components/ui/button"

import {
  CARD_CLASS,
  INPUT_CLASS,
  MAX_COMPLAINT,
  MAX_WORKSHOP,
} from "../constants"
import type { FieldErrors, ServiceFormValues } from "../types"
import { FieldMessage } from "./FieldMessage"
import { FormSection } from "./FormSection"
import { ServiceActionBar } from "./ServiceActionBar"
import { ServiceTypeChecklist } from "./ServiceTypeChecklist"
import { ServiceVehicleField } from "./ServiceVehicleField"

interface ServiceRequestFormProps {
  initialValues: ServiceFormValues
  submitLabel: string
  /** Keterangan di bawah tombol kirim. */
  caption?: string
  pending: boolean
  /** Label tombol saat mengirim, mis. "Mengirim… 45%". */
  pendingLabel?: string
  /** Kartu "Foto dokumentasi" (grid foto), di antara Keluhan dan Jenis service. */
  photos?: ReactNode
  /** Keterangan di bawah judul kartu foto. */
  photosHint?: string
  /** Pesan 422 dari server per field. */
  serverErrors: FieldErrors | null
  onSubmit: (values: ServiceFormValues) => void
}

/** Validasi lokal untuk field wajib; aturan lain dicek server (422). */
function validate(values: ServiceFormValues): FieldErrors {
  const errors: FieldErrors = {}
  if (!values.plate) errors.plate_number = "Pilih kendaraan."
  if (!values.serviceDate) errors.service_date = "Isi tanggal service."
  if (!values.complaint.trim()) errors.complaint = "Tulis keluhan kendaraan."
  return errors
}

/** Form "Ajukan service" / ubah pengajuan (SPEC C.11). */
export function ServiceRequestForm({
  initialValues,
  submitLabel,
  caption,
  pending,
  pendingLabel,
  photos,
  photosHint = "Foto kerusakan atau kondisi kendaraan",
  serverErrors,
  onSubmit,
}: ServiceRequestFormProps) {
  const [values, setValues] = useState(initialValues)
  const [localErrors, setLocalErrors] = useState<FieldErrors>({})
  const errors: FieldErrors = { ...serverErrors, ...localErrors }

  function set<K extends keyof ServiceFormValues>(
    key: K,
    value: ServiceFormValues[K]
  ) {
    setValues((prev) => ({ ...prev, [key]: value }))
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (pending) return
    const found = validate(values)
    setLocalErrors(found)
    if (Object.keys(found).length > 0) return
    onSubmit(values)
  }

  const invalid = (field: string) => (errors[field] ? true : undefined)
  const describedBy = (field: string, id: string) =>
    errors[field] ? id : undefined

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      className="flex flex-1 flex-col gap-4 px-4 pt-4"
    >
      <FormSection title="Kendaraan">
        <ServiceVehicleField
          plate={values.plate}
          onChange={(plate) => set("plate", plate)}
          error={errors.plate_number}
        />
      </FormSection>

      <FormSection title="Jadwal">
        <div className="flex flex-col gap-4">
          <div>
            <label
              htmlFor="service-date"
              className="block pb-1.5 text-base text-zinc-800"
            >
              Tanggal
            </label>
            <input
              id="service-date"
              type="date"
              required
              value={values.serviceDate}
              onChange={(e) => set("serviceDate", e.target.value)}
              aria-invalid={invalid("service_date")}
              aria-describedby={describedBy(
                "service_date",
                "service-date-error"
              )}
              className={INPUT_CLASS}
            />
            <FieldMessage
              id="service-date-error"
              message={errors.service_date}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="service-departure"
                className="block pb-1.5 text-base text-zinc-800"
              >
                Jam pergi <span className="text-zinc-500">(opsional)</span>
              </label>
              <input
                id="service-departure"
                type="time"
                value={values.departureTime}
                onChange={(e) => set("departureTime", e.target.value)}
                aria-invalid={invalid("departure_time")}
                aria-describedby={describedBy(
                  "departure_time",
                  "service-departure-error"
                )}
                className={INPUT_CLASS}
              />
              <FieldMessage
                id="service-departure-error"
                message={errors.departure_time}
              />
            </div>
            <div>
              <label
                htmlFor="service-return"
                className="block pb-1.5 text-base text-zinc-800"
              >
                Jam pulang <span className="text-zinc-500">(opsional)</span>
              </label>
              {/* Tidak dikirim saat pengajuan: diisi lewat "Isi jam pulang & selesaikan". */}
              <input
                id="service-return"
                type="time"
                disabled
                aria-describedby="service-return-hint"
                className={INPUT_CLASS}
              />
              <p
                id="service-return-hint"
                className="pt-1.5 text-sm text-zinc-600"
              >
                Isi setelah kembali
              </p>
            </div>
          </div>

          <div>
            <label
              htmlFor="service-workshop"
              className="block pb-1.5 text-base text-zinc-800"
            >
              Tujuan bengkel <span className="text-zinc-500">(opsional)</span>
            </label>
            <input
              id="service-workshop"
              type="text"
              autoComplete="off"
              maxLength={MAX_WORKSHOP}
              value={values.workshopName}
              onChange={(e) => set("workshopName", e.target.value)}
              aria-invalid={invalid("workshop_name")}
              aria-describedby={describedBy(
                "workshop_name",
                "service-workshop-error"
              )}
              className={INPUT_CLASS}
            />
            <FieldMessage
              id="service-workshop-error"
              message={errors.workshop_name}
            />
          </div>
        </div>
      </FormSection>

      <section className={CARD_CLASS}>
        <label
          htmlFor="service-complaint"
          className="block text-lg font-bold text-zinc-900"
        >
          Keluhan kendaraan
        </label>
        <textarea
          id="service-complaint"
          rows={4}
          required
          maxLength={MAX_COMPLAINT}
          value={values.complaint}
          onChange={(e) => set("complaint", e.target.value)}
          aria-invalid={invalid("complaint")}
          aria-describedby={describedBy("complaint", "service-complaint-error")}
          className={`${INPUT_CLASS} mt-3 h-auto min-h-28 resize-y py-3 leading-relaxed`}
        />
        <FieldMessage id="service-complaint-error" message={errors.complaint} />
      </section>

      {photos && (
        <section className={CARD_CLASS}>
          <h2 className="text-lg font-bold text-zinc-900">
            Foto dokumentasi{" "}
            <span className="font-normal text-zinc-500">(opsional)</span>
          </h2>
          <p className="pb-3 text-sm text-zinc-600">{photosHint}</p>
          {photos}
        </section>
      )}

      <section className={CARD_CLASS}>
        <h2 className="text-lg font-bold text-zinc-900">
          Jenis service yang diajukan{" "}
          <span className="font-normal text-zinc-500">(opsional)</span>
        </h2>
        <p className="pb-3 text-sm text-zinc-600">
          Boleh pilih lebih dari satu
        </p>
        <ServiceTypeChecklist
          value={values.serviceTypes}
          onChange={(types) => set("serviceTypes", types)}
          error={errors.service_types}
        />
      </section>

      <ServiceActionBar inline caption={caption}>
        <Button
          type="submit"
          disabled={pending}
          className="h-[50px] flex-1 gap-2 rounded-xl text-base font-semibold"
        >
          {pending ? (
            <Loader2Icon className="size-5 animate-spin" aria-hidden />
          ) : (
            <SendIcon className="size-5" aria-hidden />
          )}
          {pending && pendingLabel ? pendingLabel : submitLabel}
        </Button>
      </ServiceActionBar>
    </form>
  )
}
