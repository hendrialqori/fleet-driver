import { lazy, Suspense, useMemo, useRef, useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  OfflineBanner,
  UploadQueueDrawer,
  useUploadQueue,
  type QueueItem,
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
import { supportsInAppCamera } from "@/shared/utils/camera"
import { todayKeyWIB } from "@/shared/utils/datetime"
import { toMediaUrl } from "@/shared/utils/mediaUrl"
import { saveBlob } from "@/shared/utils/saveBlob"

import { PHOTO_FIELD_META } from "../constants"
import { useDrafts } from "../hooks/useDrafts"
import { usePhotoCapture } from "../hooks/usePhotoCapture"
import { useSlotStates, type QueueSlotInfo } from "../hooks/useSlotStates"
import { useTodayLog } from "../hooks/useTodayLog"
import { fetchPhotoBlob } from "../services/photoDownload"
import {
  countFilled,
  fuelPairWarning,
  photoFileName,
  type PhotoPresence,
} from "../utils"
import { EmptyVehicleCard } from "./EmptyVehicleCard"
import { PhotoGrid } from "./PhotoGrid"
import { PhotoSourceDrawer } from "./PhotoSourceDrawer"
import { PhotoViewer } from "./PhotoViewer"
import { ReportSkeleton } from "./ReportSkeleton"
import { ReportStatus } from "./ReportStatus"
import { SaveBar } from "./SaveBar"

// Kamera di dalam app (+ react-webcam) dimuat terpisah: baru dibutuhkan saat
// driver memotret. Dimuat lebih awal begitu pilihan sumber foto dibuka.
const loadCamera = () => import("@/components/CameraCapture")
const CameraCapture = lazy(() =>
  loadCamera().then((m) => ({ default: m.CameraCapture }))
)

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
  // Kotak yang sedang difoto lewat kamera di dalam app.
  const [cameraField, setCameraField] = useState<PhotoField | null>(null)
  const [saving, setSaving] = useState(false)

  // Field tujuan file yang dipilih (input file ada di luar drawer).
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

  // Item antrean hari ini per field (yang terbaru menang).
  const queueByField = useMemo(() => {
    const today = todayKeyWIB()
    const map: Partial<Record<PhotoField, QueueItem>> = {}
    for (const item of queue.items) {
      if (item.dayKey !== today || item.status === "expired") continue
      const prev = map[item.field]
      if (!prev || prev.createdAt < item.createdAt) map[item.field] = item
    }
    return map
  }, [queue.items])

  // Kendaraan: dari log bila ada; sebelum log ada, dari antrean (sudah
  // terkunci) atau pilihan driver.
  const queuedPlate =
    PHOTO_FIELD_ORDER.map((f) => queueByField[f]?.plateNumber).find(Boolean) ??
    null
  const plate = log ? log.plate_number : (queuedPlate ?? selectedPlate)
  const vehicle = plate
    ? vehiclesQuery.data?.find((v) => v.plate_number === plate)
    : undefined
  const slotsLocked = !log && !plate

  // Pratinjau lokal: draf + antrean.
  const draftBlobs = useMemo(() => {
    const map: Partial<Record<PhotoField, Blob>> = {}
    for (const field of PHOTO_FIELD_ORDER) {
      const blob = drafts[field]?.blob
      if (blob) map[field] = blob
    }
    return map
  }, [drafts])
  const queueBlobs = useMemo(() => {
    const map: Partial<Record<PhotoField, Blob>> = {}
    for (const field of PHOTO_FIELD_ORDER) {
      const blob = queueByField[field]?.blob
      if (blob) map[field] = blob
    }
    return map
  }, [queueByField])
  const draftUrls = useObjectUrls(draftBlobs)
  const queueUrls = useObjectUrls(queueBlobs)

  const draftSlots = useMemo(() => {
    const map: Partial<Record<PhotoField, string | null>> = {}
    for (const field of Object.keys(draftBlobs) as PhotoField[]) {
      map[field] = draftUrls[field] ?? null
    }
    return map
  }, [draftBlobs, draftUrls])

  const queueSlots = useMemo(() => {
    const map: Partial<Record<PhotoField, QueueSlotInfo>> = {}
    for (const field of PHOTO_FIELD_ORDER) {
      const item = queueByField[field]
      if (!item) continue
      map[field] = {
        id: item.id,
        status:
          item.status === "uploading"
            ? "uploading"
            : item.status === "failed"
              ? "failed"
              : "queued",
        previewUrl: queueUrls[field] ?? null,
        error: item.lastError ?? undefined,
        waiting: !online
          ? "signal"
          : item.attempts > 0 && item.lastError
            ? "retry"
            : "turn",
      }
    }
    return map
  }, [queueByField, queueUrls, online])

  const slots = useSlotStates({
    log,
    locked: slotsLocked,
    drafts: draftSlots,
    queue: queueSlots,
    processing,
  })

  // Terisi = foto server + antrean (draf tidak dihitung).
  const presence = useMemo(() => {
    const p: PhotoPresence = {
      odometer_start: null,
      odometer_end: null,
      fuel_from_zero: null,
      fuel_receipt: null,
    }
    for (const field of PHOTO_FIELD_ORDER) {
      p[field] = log?.photos[field] ?? queueByField[field] ?? null
    }
    return p
  }, [log, queueByField])
  const filled = countFilled(presence)

  const activeSlot = slots.find((s) => s.field === activeField)
  const viewerSlot = slots.find((s) => s.field === viewerField)

  // Referensinya stabil berkat React Compiler → PhotoSlot (memo) yang tidak
  // berubah tidak di-render ulang.
  function openSource(field: PhotoField) {
    if (supportsInAppCamera()) void loadCamera()
    setActiveField(field)
    setSourceOpen(true)
  }

  // Dipanggil langsung di handler klik: `.click()` tidak boleh setelah await.
  // Kamera di dalam app bila didukung; selain itu kamera bawaan HP.
  function handleCamera() {
    pickFieldRef.current = activeField
    if (supportsInAppCamera()) setCameraField(activeField)
    else picker.openCamera()
    setSourceOpen(false)
  }

  function handleCameraCapture(file: File) {
    const field = cameraField
    setCameraField(null)
    if (field) void capture(field, file, "camera")
  }

  // Kamera di dalam app gagal (izin ditolak dll.): langsung di handler klik.
  function handleCameraFallback() {
    pickFieldRef.current = cameraField
    setCameraField(null)
    picker.openCamera()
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
    const local =
      status === "draft"
        ? draftBlobs[field]
        : status === "sent"
          ? undefined
          : queueBlobs[field]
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
    const after: PhotoPresence = { ...presence }
    for (const field of Object.keys(drafts) as PhotoField[]) after[field] = true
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

      {cameraField && (
        <Suspense
          fallback={<div className="fixed inset-0 z-60 bg-black" aria-hidden />}
        >
          <CameraCapture
            title={PHOTO_FIELD_META[cameraField].label}
            onCapture={handleCameraCapture}
            onClose={() => setCameraField(null)}
            onFallback={handleCameraFallback}
          />
        </Suspense>
      )}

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
