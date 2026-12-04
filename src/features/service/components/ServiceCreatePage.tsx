import { useState } from "react"

import { PageHeader } from "@/components/PageHeader"
import { useSelectedVehicle } from "@/features/vehicle"
import { todayKeyWIB } from "@/shared/utils/datetime"

import { toBody } from "../formValues"
import { useServiceActions } from "../hooks/useServiceActions"
import { useServiceFormSubmit } from "../hooks/useServiceFormSubmit"
import { useServicePermissions } from "../hooks/useServicePermissions"
import { useServiceTypes } from "../hooks/useServiceTypes"
import type { PickedPhoto, ServiceFormValues } from "../types"
import { ServicePhotoPicker } from "./ServicePhotoPicker"
import { ServiceRequestForm } from "./ServiceRequestForm"

/**
 * "Ajukan service" (`/service/baru`). Kendaraan awal = pilihan hari ini di
 * Laporan. Foto dokumentasi ikut dalam request pengajuan.
 */
export function ServiceCreatePage() {
  const { plate } = useSelectedVehicle()
  const { create } = useServiceActions()
  const { canCreate } = useServicePermissions()
  const serviceTypes = useServiceTypes().data
  const { serverErrors, setServerErrors, onError, onSaved } =
    useServiceFormSubmit()
  const [initialValues] = useState<ServiceFormValues>(() => ({
    plate,
    serviceDate: todayKeyWIB(),
    departureTime: "",
    workshopName: "",
    complaint: "",
    serviceTypes: [],
  }))
  const [photos, setPhotos] = useState<PickedPhoto[]>([])
  const [progress, setProgress] = useState<number | null>(null)

  return (
    <>
      <PageHeader title="Ajukan service" backTo="/service" />
      {!canCreate ? (
        <p className="px-4 pt-6 text-base text-zinc-700">
          Akun ini tidak bisa mengajukan service. Hubungi admin fleet.
        </p>
      ) : (
        <ServiceRequestForm
          initialValues={initialValues}
          submitLabel="Kirim pengajuan"
          caption="Pengajuan dikirim ke supervisor untuk di-approve"
          pending={create.isPending}
          pendingLabel={
            progress !== null && progress < 100
              ? `Mengirim… ${progress}%`
              : "Mengirim…"
          }
          photos={
            <ServicePhotoPicker
              photos={photos}
              onChange={setPhotos}
              disabled={create.isPending}
              error={serverErrors?.documentation_photos}
            />
          }
          serverErrors={serverErrors}
          onSubmit={(values) => {
            setServerErrors(null)
            setProgress(null)
            create.mutate(
              {
                body: toBody(values, serviceTypes),
                photos: photos.map((p) => p.file),
                onProgress: setProgress,
              },
              {
                onSuccess: (request) => onSaved(request, "Pengajuan dikirim"),
                onError,
              }
            )
          }}
        />
      )}
    </>
  )
}
