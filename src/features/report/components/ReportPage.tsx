import { useMemo, useRef, useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { useAuth } from "@/features/auth"
import {
  useSelectedVehicle,
  useVehicleLock,
  useVehicles,
  VehicleCard,
  VehiclePickerDrawer,
} from "@/features/vehicle"
import { useObjectUrls } from "@/shared/hooks/useObjectUrls"
import { isApiError } from "@/shared/lib/api"
import { queryClient } from "@/shared/lib/queryClient"
import { queryKeys } from "@/shared/lib/queryKeys"
import type { PhotoField, TodayLogResponse } from "@/shared/types/api"

import { PHOTO_FIELD_META } from "../constants"
import { useDrafts } from "../hooks/useDrafts"
import { usePhotoCapture } from "../hooks/usePhotoCapture"
import { usePhotoPicker } from "../hooks/usePhotoPicker"
import { useSlotStates, type QueueSlotInfo } from "../hooks/useSlotStates"
import { useTodayLog } from "../hooks/useTodayLog"
import { countFilled, fuelPairWarning } from "../utils"
import { EmptyVehicleCard } from "./EmptyVehicleCard"
import { PhotoGrid } from "./PhotoGrid"
import { PhotoSourceDrawer } from "./PhotoSourceDrawer"
import { PhotoViewer } from "./PhotoViewer"
import { ReportSkeleton } from "./ReportSkeleton"
import { ReportStatus } from "./ReportStatus"
import { SaveBar } from "./SaveBar"

const EMPTY_PRESENCE: Record<PhotoField, null> = {
  odometer_start: null,
  odometer_end: null,
  fuel_from_zero: null,
  fuel_receipt: null,
}

/** Laporan hari ini (SPEC C.2 langkah 3–4). */
export function ReportPage() {
  const driverId = useAuth()?.driver.id ?? 0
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
  const { capture } = usePhotoCapture(setDraft)

  const [pickerOpen, setPickerOpen] = useState(false)
  const [sourceOpen, setSourceOpen] = useState(false)
  const [activeField, setActiveField] = useState<PhotoField | null>(null)
  const [viewerField, setViewerField] = useState<PhotoField | null>(null)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState<{
    field: PhotoField
    progress: number
  } | null>(null)

  // Field tujuan file yang dipilih (input file ada di luar drawer).
  const pickFieldRef = useRef<PhotoField | null>(null)
  const picker = usePhotoPicker((file, source) => {
    const field = pickFieldRef.current
    if (field) void capture(field, file, source)
  })

  const log = logQuery.data?.log ?? null
  const { locked } = useVehicleLock({ hasLog: log !== null, queuedToday: 0 })

  // Kendaraan: dari log bila ada (terkunci), selain itu pilihan driver.
  const plate = log ? log.plate_number : selectedPlate
  const vehicle = plate
    ? vehiclesQuery.data?.find((v) => v.plate_number === plate)
    : undefined
  const slotsLocked = !log && !selectedPlate

  // Pratinjau lokal draf.
  const draftBlobs = useMemo(() => {
    const map: Partial<Record<PhotoField, Blob>> = {}
    for (const [field, draft] of Object.entries(drafts)) {
      map[field as PhotoField] = draft.blob
    }
    return map
  }, [drafts])
  const draftUrls = useObjectUrls(draftBlobs)

  const draftSlots = useMemo(() => {
    const map: Partial<Record<PhotoField, string | null>> = {}
    for (const field of Object.keys(drafts) as PhotoField[]) {
      if (uploading?.field === field) continue
      map[field] = draftUrls[field] ?? null
    }
    return map
  }, [drafts, draftUrls, uploading])

  // SEMENTARA (Fase 4): foto yang sedang dikirim langsung.
  const queueSlots = useMemo(() => {
    const map: Partial<Record<PhotoField, QueueSlotInfo>> = {}
    if (uploading) {
      map[uploading.field] = {
        id: "inflight",
        status: "uploading",
        previewUrl: draftUrls[uploading.field] ?? null,
        progress: uploading.progress,
      }
    }
    return map
  }, [uploading, draftUrls])

  const slots = useSlotStates({
    log,
    locked: slotsLocked,
    drafts: draftSlots,
    queue: queueSlots,
  })
  const filled = countFilled(log?.photos ?? EMPTY_PRESENCE)

  const activeSlot = slots.find((s) => s.field === activeField)
  const viewerSlot = slots.find((s) => s.field === viewerField)

  function openSource(field: PhotoField) {
    setActiveField(field)
    setSourceOpen(true)
  }

  // Dipanggil langsung di handler klik: `.click()` tidak boleh setelah await.
  function handleCamera() {
    pickFieldRef.current = activeField
    picker.openCamera()
    setSourceOpen(false)
  }

  function handleGallery() {
    pickFieldRef.current = activeField
    picker.openGallery()
    setSourceOpen(false)
  }

  async function handleSave() {
    if (saving || draftCount === 0) return
    setSaving(true)
    try {
      await commitAll({
        plate: selectedPlate,
        onProgress: (field, progress) => setUploading({ field, progress }),
      })
      toast.success("Foto disimpan")
      const latest = queryClient.getQueryData<TodayLogResponse>(
        queryKeys.todayLog(driverId)
      )?.log
      const warning = latest ? fuelPairWarning(latest.photos) : null
      if (warning) toast.warning(warning)
    } catch (error) {
      toast.error(
        isApiError(error) ? error.message : "Foto gagal disimpan. Coba lagi."
      )
    } finally {
      setUploading(null)
      setSaving(false)
    }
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

  return (
    <div className="relative -mt-12 flex flex-1 flex-col gap-6 px-4">
      {slotsLocked ? (
        <EmptyVehicleCard onPick={() => setPickerOpen(true)} />
      ) : (
        <VehicleCard
          plate={plate}
          brandModel={vehicle?.brand_model}
          photoUrl={vehicle?.photo_url}
          locked={locked}
          onChange={() => setPickerOpen(true)}
        >
          <ReportStatus filled={filled} />
        </VehicleCard>
      )}

      <PhotoGrid
        slots={slots}
        locked={slotsLocked}
        onOpen={saving ? undefined : openSource}
      />

      {!slotsLocked && (
        <SaveBar
          draftCount={draftCount}
          queuedCount={0}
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
          activeSlot?.previewUrl
            ? () => {
                setSourceOpen(false)
                setViewerField(activeField)
              }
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
