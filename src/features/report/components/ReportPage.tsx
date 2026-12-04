import { useRef, useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  OfflineBanner,
  UploadQueueDrawer,
  useUploadQueue,
} from "@/features/upload-queue"
import {
  useSelectedVehicle,
  useVehicleLock,
  useVehicles,
  VehicleCard,
  VehiclePickerDrawer,
} from "@/features/vehicle"
import { useObjectUrls } from "@/shared/hooks/useObjectUrls"
import { useOnlineStatus } from "@/shared/hooks/useOnlineStatus"
import { usePhotoPicker } from "@/shared/hooks/usePhotoPicker"
import { isOnline } from "@/shared/lib/networkStatus"
import type { PhotoField } from "@/shared/types/api"
import { PHOTO_FIELD_ORDER } from "@/shared/types/photo"
import { todayKeyWIB } from "@/shared/utils/datetime"
import { toMediaUrl } from "@/shared/utils/mediaUrl"
import { saveBlob } from "@/shared/utils/saveBlob"

import { PHOTO_FIELD_META } from "../constants"
import { useDrafts } from "../hooks/useDrafts"
import { usePhotoCapture } from "../hooks/usePhotoCapture"
import { useTodayLog } from "../hooks/useTodayLog"
import { fetchPhotoBlob } from "../services/photoDownload"
import { buildSlot, latestQueueItems } from "../slots"
import { fuelPairWarning, photoFileName, type PhotoPresence } from "../utils"
import { EmptyVehicleCard } from "./EmptyVehicleCard"
import { PhotoGrid } from "./PhotoGrid"
import { PhotoSourceDrawer } from "./PhotoSourceDrawer"
import { PhotoViewer } from "./PhotoViewer"
import { ReportSkeleton } from "./ReportSkeleton"
import { ReportStatus } from "./ReportStatus"
import { SaveBar } from "./SaveBar"

/** Laporan hari ini (SPEC C.2 langkah 3–4, C.5). */
export function ReportPage() {
  const logQuery = useTodayLog()
  const vehiclesQuery = useVehicles()
  const { plate: selectedPlate, setPlate } = useSelectedVehicle()
  const {
    drafts,
    count: draftCount,
    setDraft,
    discardDraft,
    commitAll,
  } = useDrafts()
  const queue = useUploadQueue()
  const online = useOnlineStatus()
  const { capture, processing } = usePhotoCapture(setDraft)

  const [pickerOpen, setPickerOpen] = useState(false)
  const [queueOpen, setQueueOpen] = useState(false)
  const [sourceOpen, setSourceOpen] = useState(false)
  const [activeField, setActiveField] = useState<PhotoField | null>(null)
  const [viewerField, setViewerField] = useState<PhotoField | null>(null)
  const [saving, setSaving] = useState(false)

  // Field tujuan foto yang dipilih (kamera/galeri ada di luar drawer).
  const pickFieldRef = useRef<PhotoField | null>(null)
  const picker = usePhotoPicker(([file], source) => {
    const field = pickFieldRef.current
    if (field && file) void capture(field, file, source)
  })

  const log = logQuery.data?.log ?? null
  const { locked } = useVehicleLock({
    hasLog: log !== null,
    queuedToday: queue.todayCount,
  })
  const queued = latestQueueItems(queue.items, todayKeyWIB())

  // Kendaraan: dari log bila ada; sebelum log ada, dari antrean (sudah
  // terkunci) atau pilihan driver.
  const queuedPlate =
    PHOTO_FIELD_ORDER.map((f) => queued[f]?.plateNumber).find(Boolean) ?? null
  const plate = log ? log.plate_number : (queuedPlate ?? selectedPlate)
  const vehicle = plate
    ? vehiclesQuery.data?.find((v) => v.plate_number === plate)
    : undefined
  const slotsLocked = !log && !plate

  // Foto lokal per kotak (draf, atau antrean bila tidak ada draf): pratinjau
  // dan unduh tanpa sinyal.
  const localBlobs: Partial<Record<PhotoField, Blob>> = {}
  for (const field of PHOTO_FIELD_ORDER) {
    const blob = drafts[field]?.blob ?? queued[field]?.blob
    if (blob) localBlobs[field] = blob
  }
  const localUrls = useObjectUrls(localBlobs)

  const slots = PHOTO_FIELD_ORDER.map((field) =>
    buildSlot(field, {
      log,
      locked: slotsLocked,
      processing,
      hasDraft: (f) => f in drafts,
      queued,
      localUrls,
      online,
    })
  )

  // Terisi = foto server + antrean (draf tidak dihitung).
  const isFilled = (field: PhotoField) =>
    Boolean(log?.photos[field] ?? queued[field])
  const filled = PHOTO_FIELD_ORDER.filter(isFilled).length

  const activeSlot = slots.find((s) => s.field === activeField)
  const viewerSlot = slots.find((s) => s.field === viewerField)

  function openSource(field: PhotoField) {
    picker.preloadCamera()
    setActiveField(field)
    setSourceOpen(true)
  }

  // Dipanggil langsung di handler klik: `.click()` tidak boleh setelah await.
  function handleCamera() {
    pickFieldRef.current = activeField
    if (activeField) picker.openCamera(PHOTO_FIELD_META[activeField].label)
    setSourceOpen(false)
  }

  function handleGallery() {
    pickFieldRef.current = activeField
    picker.openGallery()
    setSourceOpen(false)
  }

  // Unduh foto kotak aktif: draf/antrean dari HP (tanpa sinyal pun bisa),
  // foto terkirim diambil dari server.
  async function handleDownload() {
    const slot = activeSlot
    setSourceOpen(false)
    if (!slot?.previewUrl) return
    const { field, status } = slot
    const name = photoFileName(
      PHOTO_FIELD_META[field].label,
      plate,
      todayKeyWIB()
    )
    const local = status === "sent" ? undefined : localBlobs[field]
    if (local) {
      saveBlob(local, name)
      return
    }
    const url = toMediaUrl(slot.previewUrl)
    const toastId = toast.loading("Mengunduh foto…")
    try {
      saveBlob(await fetchPhotoBlob(url), name)
      toast.dismiss(toastId)
    } catch {
      // Server foto menolak (CORS) / offline: buka di tab baru untuk disimpan
      // manual (tekan lama foto). Dibuka dari tombol agar tidak diblokir.
      toast.error("Foto tidak bisa diunduh langsung.", {
        id: toastId,
        action: {
          label: "Buka foto",
          onClick: () => window.open(url, "_blank", "noopener"),
        },
      })
    }
  }

  async function handleSave() {
    if (saving || draftCount === 0 || processing.size > 0) return
    setSaving(true)
    // Kelengkapan setelah Simpan: server + antrean + draf yang akan masuk.
    const after = Object.fromEntries(
      PHOTO_FIELD_ORDER.map((f) => [f, isFilled(f) || f in drafts])
    ) as PhotoPresence
    // Rantai promise, bukan try/finally: React Compiler belum mendukung
    // `finally` dan akan melewati (tidak memoisasi) seluruh komponen.
    await commitAll({ plate })
      .then(
        () => {
          toast.success(
            isOnline()
              ? "Foto disimpan"
              : "Foto disimpan di HP, dikirim saat ada sinyal"
          )
          const warning = fuelPairWarning(after)
          if (warning) toast.warning(warning)
        },
        () => {
          toast.error("Foto gagal disimpan di HP. Coba lagi.")
        }
      )
      .finally(() => setSaving(false))
  }

  if (!logQuery.data) {
    return (
      <div className="relative -mt-12 flex flex-col gap-6 px-4">
        {logQuery.isError ? (
          <section className="flex flex-col items-center gap-3 rounded-2xl bg-white p-5 text-center shadow-[0_4px_16px_rgba(0,0,0,0.08)]">
            <p className="text-base text-zinc-700">
              Laporan hari ini belum bisa dimuat. Periksa sinyal lalu coba lagi.
            </p>
            <Button
              variant="outline"
              className="h-11 rounded-xl px-4"
              onClick={() => logQuery.refetch()}
            >
              Coba lagi
            </Button>
          </section>
        ) : (
          <ReportSkeleton />
        )}
      </div>
    )
  }

  const banner = (
    <OfflineBanner
      pendingCount={queue.pendingCount}
      problemCount={queue.failedCount + queue.expiredCount}
      onOpen={() => setQueueOpen(true)}
    />
  )

  return (
    <div className="relative -mt-12 flex flex-1 flex-col gap-6 px-4">
      {slotsLocked ? (
        <div className="overflow-hidden rounded-2xl">
          {banner}
          <EmptyVehicleCard onPick={() => setPickerOpen(true)} />
        </div>
      ) : (
        <VehicleCard
          plate={plate}
          brandModel={vehicle?.brand_model}
          photoUrl={vehicle?.photo_url}
          locked={locked}
          onChange={() => setPickerOpen(true)}
          banner={banner}
        >
          <ReportStatus filled={filled} />
        </VehicleCard>
      )}

      <PhotoGrid
        slots={slots}
        locked={slotsLocked}
        onOpen={openSource}
        onRetry={queue.retry}
      />

      {!slotsLocked && (
        <SaveBar
          draftCount={draftCount}
          processing={processing.size > 0}
          saving={saving}
          onSave={handleSave}
        />
      )}

      {picker.inputs}

      <PhotoSourceDrawer
        open={sourceOpen}
        meta={activeField ? PHOTO_FIELD_META[activeField] : null}
        onOpenChange={setSourceOpen}
        onCamera={handleCamera}
        onGallery={handleGallery}
        onView={
          activeSlot?.previewUrl && activeSlot.status !== "processing"
            ? () => {
                setSourceOpen(false)
                setViewerField(activeField)
              }
            : undefined
        }
        onDownload={
          activeSlot?.previewUrl && activeSlot.status !== "processing"
            ? () => void handleDownload()
            : undefined
        }
        onDiscardDraft={
          activeSlot?.status === "draft" && activeField
            ? () => {
                setSourceOpen(false)
                void discardDraft(activeField)
              }
            : undefined
        }
      />

      <PhotoViewer
        url={viewerSlot?.previewUrl ?? null}
        title={viewerField ? PHOTO_FIELD_META[viewerField].label : ""}
        onClose={() => setViewerField(null)}
      />

      <UploadQueueDrawer open={queueOpen} onOpenChange={setQueueOpen} />

      {!locked && (
        <VehiclePickerDrawer
          open={pickerOpen}
          onOpenChange={setPickerOpen}
          selectedPlate={selectedPlate}
          onConfirm={setPlate}
        />
      )}
    </div>
  )
}
