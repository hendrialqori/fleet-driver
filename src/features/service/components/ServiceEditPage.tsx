import { Link, useParams } from "react-router"

import { buttonVariants } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"

import { fromRequest, toBody } from "../formValues"
import { useServiceActions } from "../hooks/useServiceActions"
import { useServiceFormSubmit } from "../hooks/useServiceFormSubmit"
import { useServicePermissions } from "../hooks/useServicePermissions"
import { useServiceRequest } from "../hooks/useServiceRequest"
import { useServiceTypes } from "../hooks/useServiceTypes"
import { errorMessage, serviceAbilities } from "../utils"
import { PageHeader } from "@/components/PageHeader"
import { ServicePhotoGallery } from "./ServicePhotoGallery"
import { ServicePhotoManager } from "./ServicePhotoManager"
import { ServiceRequestForm } from "./ServiceRequestForm"

/** Ubah pengajuan (`/service/:id/ubah`), hanya pemilik & `pending`. */
export function ServiceEditPage() {
  const id = Number(useParams().id)
  const query = useServiceRequest(id)
  const { update } = useServiceActions()
  const { me } = useServicePermissions()
  const serviceTypes = useServiceTypes().data
  const { serverErrors, setServerErrors, onError, onSaved } =
    useServiceFormSubmit()
  const request = query.data

  let body
  if (!request) {
    body = query.isError ? (
      <p className="px-4 pt-6 text-base text-zinc-700">
        {errorMessage(query.error, "Pengajuan belum bisa dimuat.")}
      </p>
    ) : (
      <div className="flex flex-col gap-4 px-4 pt-4" aria-busy>
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-56 rounded-2xl" />
      </div>
    )
  } else if (!serviceAbilities(request, me).update) {
    body = (
      <div className="flex flex-col items-start gap-4 px-4 pt-6">
        <p className="text-base text-zinc-700">
          Pengajuan ini sudah tidak bisa diubah.
        </p>
        <Link
          to={`/service/${id}`}
          replace
          className={buttonVariants({
            variant: "outline",
            className: "h-11 rounded-xl px-4",
          })}
        >
          Lihat pengajuan
        </Link>
      </div>
    )
  } else {
    body = (
      <ServiceRequestForm
        key={request.id}
        initialValues={fromRequest(request)}
        submitLabel="Simpan perubahan"
        pending={update.isPending}
        // Foto diubah langsung lewat /photos (bukan lewat "Simpan perubahan").
        photos={
          request.photos ? (
            <ServicePhotoManager request={request} type="documentation" />
          ) : (
            <ServicePhotoGallery request={request} type="documentation" />
          )
        }
        photosHint="Foto kerusakan atau kondisi kendaraan. Perubahan foto langsung tersimpan."
        serverErrors={serverErrors}
        onSubmit={(values) => {
          setServerErrors(null)
          update.mutate(
            { id, body: toBody(values, serviceTypes) },
            {
              onSuccess: (saved) => onSaved(saved, "Pengajuan diperbarui"),
              onError,
            }
          )
        }}
      />
    )
  }

  return (
    <>
      <PageHeader title="Ubah pengajuan" backTo={`/service/${id}`} />
      {body}
    </>
  )
}
