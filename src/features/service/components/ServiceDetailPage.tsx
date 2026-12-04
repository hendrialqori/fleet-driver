import {
  CheckIcon,
  DownloadIcon,
  Loader2Icon,
  PencilIcon,
  Trash2Icon,
  XIcon,
} from "lucide-react"
import { useState } from "react"
import { Link, useNavigate, useParams } from "react-router"
import { toast } from "sonner"

import { PageHeader } from "@/components/PageHeader"
import { Button, buttonVariants } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { formatTime } from "@/shared/utils/datetime"

import { CARD_CLASS, MAX_PHOTOS } from "../constants"
import { useServiceActions } from "../hooks/useServiceActions"
import { useServicePdf } from "../hooks/useServicePdf"
import { useServicePermissions } from "../hooks/useServicePermissions"
import { useServiceRequest } from "../hooks/useServiceRequest"
import {
  errorMessage,
  formatReturnedAt,
  formatServiceDate,
  isGoneOrForbidden,
  photoCount,
  serviceAbilities,
} from "../utils"
import { CompleteServiceDrawer } from "./CompleteServiceDrawer"
import { ConfirmDrawer } from "./ConfirmDrawer"
import { DetailRow } from "./DetailRow"
import { RejectServiceDrawer } from "./RejectServiceDrawer"
import { ServiceActionBar } from "./ServiceActionBar"
import { ServicePhotoGallery } from "./ServicePhotoGallery"
import { ServicePhotoManager } from "./ServicePhotoManager"
import { ServiceStatusCard } from "./ServiceStatusCard"
import { ServiceTypeChips } from "./ServiceTypeChips"

type Dialog = "approve" | "reject" | "delete" | "complete" | null

const ACTION_CLASS = "h-[50px] flex-1 gap-2 rounded-xl text-base font-semibold"

/**
 * Detail pengajuan (`/service/:id`), dibuka dari menu Service, Approval, atau
 * notifikasi. Tombol dari permission + status + pemilik (`serviceAbilities`).
 */
export function ServiceDetailPage() {
  const id = Number(useParams().id)
  const navigate = useNavigate()
  const query = useServiceRequest(id)
  const { approve, remove } = useServiceActions()
  const { me, canApprove } = useServicePermissions()
  const pdf = useServicePdf()
  const [dialog, setDialog] = useState<Dialog>(null)
  const request = query.data
  // Dihitung dari permission + status + pemilik (bukan dari respons).
  const can = request ? serviceAbilities(request, me) : null

  // Dibuka langsung (mis. dari push) tanpa riwayat: kembali ke daftar asalnya.
  const listPath = can && !can.owner && canApprove ? "/approval" : "/service"

  if (!request || !can) {
    return (
      <>
        <PageHeader title="Detail pengajuan" backTo={listPath} />
        {query.isError ? (
          <div className="flex flex-col items-start gap-4 px-4 pt-6">
            <p className="text-base text-zinc-700">
              {errorMessage(query.error, "Pengajuan belum bisa dimuat.")}
            </p>
            {isGoneOrForbidden(query.error) ? (
              <Link
                to={listPath}
                replace
                className={buttonVariants({
                  variant: "outline",
                  className: "h-11 rounded-xl px-4",
                })}
              >
                Kembali ke daftar
              </Link>
            ) : (
              <Button
                variant="outline"
                className="h-11 rounded-xl px-4"
                onClick={() => void query.refetch()}
              >
                Coba lagi
              </Button>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-4 px-4 pt-4" aria-busy>
            <Skeleton className="h-20 rounded-2xl" />
            <Skeleton className="h-72 rounded-2xl" />
          </div>
        )}
      </>
    )
  }

  // Data dari daftar (tanpa `photos`) belum boleh dipakai untuk mengubah foto.
  const detailed = request.photos !== undefined
  const documentationCount = photoCount(request, "documentation")
  const proofCount = photoCount(request, "proof")

  function handleApprove() {
    approve.mutate(id, {
      onSuccess: () => {
        toast.success("Pengajuan disetujui")
        setDialog(null)
      },
      onError: (err) => {
        setDialog(null)
        if (!isGoneOrForbidden(err)) {
          toast.error(errorMessage(err, "Pengajuan belum bisa di-approve."))
        }
      },
    })
  }

  function handleDelete() {
    remove.mutate(id, {
      onSuccess: () => {
        toast.success("Pengajuan dihapus")
        setDialog(null)
        void navigate("/service", { replace: true })
      },
      onError: (err) => {
        setDialog(null)
        if (!isGoneOrForbidden(err)) {
          toast.error(errorMessage(err, "Pengajuan belum bisa dihapus."))
        }
      },
    })
  }

  const rejected = request.status === "rejected"
  const hasActions =
    can.approve ||
    can.reject ||
    can.complete ||
    can.update ||
    can.delete ||
    can.downloadPdf
  const submittedBy = request.driver
    ? `${request.driver.fullname} · ${formatTime(request.created_at)}`
    : formatTime(request.created_at)

  return (
    <>
      <PageHeader title="Detail pengajuan" backTo={listPath} />
      <div className="flex flex-1 flex-col gap-4 px-4 pt-4">
        <ServiceStatusCard request={request} />

        <section className={CARD_CLASS}>
          <h2 className="pb-1 text-lg font-bold text-zinc-900">
            Data pengajuan
          </h2>
          <dl>
            {!can.owner && (
              <DetailRow label="Diajukan oleh" value={submittedBy} />
            )}
            <DetailRow label="Jenis unit / plat" value={request.plate_number} />
            <DetailRow
              label="Driver"
              value={request.driver?.fullname ?? "Tidak diketahui"}
            />
            <DetailRow label="Tanggal" value={formatServiceDate(request)} />
            <DetailRow
              label="Jam pergi"
              value={
                request.departed_at ? formatTime(request.departed_at) : null
              }
            />
            <DetailRow label="Jam pulang" value={formatReturnedAt(request)} />
            <DetailRow label="Tujuan bengkel" value={request.workshop_name} />
          </dl>

          <div className="mt-3 border-t border-zinc-200 pt-3">
            <h3 className="text-base text-zinc-600">Keluhan</h3>
            <p className="pt-1 text-base whitespace-pre-line text-zinc-900">
              {request.complaint}
            </p>
            {request.service_types.length > 0 && (
              <>
                <h3 className="pt-3 pb-2 text-base text-zinc-600">
                  Jenis service
                </h3>
                <ServiceTypeChips types={request.service_types} />
              </>
            )}
            {(can.editDocumentation || documentationCount > 0) && (
              <>
                <div className="flex items-baseline justify-between gap-3 pt-4 pb-2">
                  <h3 className="text-base text-zinc-600">Foto dokumentasi</h3>
                  <span className="text-sm text-zinc-600">
                    {can.editDocumentation
                      ? `${documentationCount}/${MAX_PHOTOS}`
                      : `${documentationCount} foto`}
                  </span>
                </div>
                {can.editDocumentation && detailed ? (
                  <ServicePhotoManager request={request} type="documentation" />
                ) : (
                  <ServicePhotoGallery request={request} type="documentation" />
                )}
              </>
            )}
          </div>
        </section>

        {(can.editProof || proofCount > 0) && (
          <section className={CARD_CLASS} aria-labelledby="proof-title">
            <div className="flex items-baseline justify-between gap-3">
              <h2 id="proof-title" className="text-lg font-bold text-zinc-900">
                Bukti service
              </h2>
              <span className="text-sm text-zinc-600">
                {can.editProof
                  ? `${proofCount}/${MAX_PHOTOS}`
                  : `${proofCount} foto`}
              </span>
            </div>
            <p className="pb-3 text-sm text-zinc-600">
              Foto nota bengkel atau hasil pekerjaan
            </p>
            {can.editProof && detailed ? (
              <ServicePhotoManager request={request} type="proof" />
            ) : (
              <ServicePhotoGallery request={request} type="proof" />
            )}
          </section>
        )}

        {hasActions ? (
          <ServiceActionBar
            caption={
              can.complete && !can.completeReady
                ? "Upload minimal 1 foto bukti service"
                : undefined
            }
          >
            {can.reject && (
              <Button
                variant="outline"
                className={`${ACTION_CLASS} border-zinc-300 text-primary`}
                onClick={() => setDialog("reject")}
              >
                <XIcon className="size-5" aria-hidden />
                Tolak
              </Button>
            )}
            {can.approve && (
              <Button
                className={`${ACTION_CLASS} flex-[2]`}
                onClick={() => setDialog("approve")}
              >
                <CheckIcon className="size-5" aria-hidden />
                Approve pengajuan
              </Button>
            )}
            {can.delete && (
              <Button
                variant="outline"
                className={`${ACTION_CLASS} border-red-200 text-primary`}
                onClick={() => setDialog("delete")}
              >
                <Trash2Icon className="size-5" aria-hidden />
                {rejected ? "Hapus pengajuan" : "Hapus"}
              </Button>
            )}
            {can.update && (
              <Link
                to={`/service/${id}/ubah`}
                className={buttonVariants({ className: ACTION_CLASS })}
              >
                <PencilIcon className="size-5" aria-hidden />
                Ubah
              </Link>
            )}
            {can.downloadPdf && (
              <Button
                className={ACTION_CLASS}
                disabled={pdf.pending}
                aria-busy={pdf.pending || undefined}
                onClick={() => pdf.download(id)}
              >
                {pdf.pending ? (
                  <Loader2Icon className="size-5 animate-spin" aria-hidden />
                ) : (
                  <DownloadIcon className="size-5" aria-hidden />
                )}
                {pdf.pending ? "Menyiapkan PDF…" : "Unduh PDF"}
              </Button>
            )}
            {can.complete && (
              <Button
                className={ACTION_CLASS}
                disabled={!can.completeReady}
                onClick={() => setDialog("complete")}
              >
                Isi jam pulang & selesaikan
              </Button>
            )}
          </ServiceActionBar>
        ) : (
          query.isFetching && (
            <p className="flex items-center justify-center gap-2 pb-4 text-sm text-zinc-600">
              <Loader2Icon className="size-4 animate-spin" aria-hidden />
              Memperbarui…
            </p>
          )
        )}
      </div>

      <ConfirmDrawer
        open={dialog === "approve"}
        onOpenChange={(open) => setDialog(open ? "approve" : null)}
        title="Approve pengajuan?"
        description={`Pengajuan service ${request.plate_number}${
          request.driver ? ` dari ${request.driver.fullname}` : ""
        } akan disetujui.`}
        confirmLabel="Approve"
        pending={approve.isPending}
        onConfirm={handleApprove}
      />
      <RejectServiceDrawer
        open={dialog === "reject"}
        onOpenChange={(open) => setDialog(open ? "reject" : null)}
        request={request}
      />
      <ConfirmDrawer
        open={dialog === "delete"}
        onOpenChange={(open) => setDialog(open ? "delete" : null)}
        title="Hapus pengajuan?"
        description="Pengajuan yang dihapus tidak bisa dikembalikan."
        confirmLabel="Hapus pengajuan"
        pending={remove.isPending}
        onConfirm={handleDelete}
      />
      <CompleteServiceDrawer
        open={dialog === "complete"}
        onOpenChange={(open) => setDialog(open ? "complete" : null)}
        request={request}
      />
    </>
  )
}
