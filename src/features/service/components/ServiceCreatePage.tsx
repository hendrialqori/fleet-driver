import { useState } from "react"

import { useSelectedVehicle } from "@/features/vehicle"
import { todayKeyWIB } from "@/shared/utils/datetime"

import { toBody } from "../formValues"
import { useServiceActions } from "../hooks/useServiceActions"
import { useServiceFormSubmit } from "../hooks/useServiceFormSubmit"
import { useServicePermissions } from "../hooks/useServicePermissions"
import type { ServiceFormValues } from "../types"
import { PageHeader } from "@/components/PageHeader"
import { ServiceRequestForm } from "./ServiceRequestForm"

/** "Ajukan service" (`/service/baru`). Kendaraan awal = pilihan hari ini di Laporan. */
export function ServiceCreatePage() {
  const { plate } = useSelectedVehicle()
  const { create } = useServiceActions()
  const { canCreate } = useServicePermissions()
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
          serverErrors={serverErrors}
          onSubmit={(values) => {
            setServerErrors(null)
            create.mutate(toBody(values), {
              onSuccess: (request) => onSaved(request, "Pengajuan dikirim"),
              onError,
            })
          }}
        />
      )}
    </>
  )
}
