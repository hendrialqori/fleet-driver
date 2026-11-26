import { useState } from "react"

import { Button } from "@/components/ui/button"
import {
  useSelectedVehicle,
  useVehicleLock,
  useVehicles,
  VehicleCard,
  VehiclePickerDrawer,
} from "@/features/vehicle"

import { useSlotStates } from "../hooks/useSlotStates"
import { useTodayLog } from "../hooks/useTodayLog"
import { countFilled } from "../utils"
import { EmptyVehicleCard } from "./EmptyVehicleCard"
import { PhotoGrid } from "./PhotoGrid"
import { ReportSkeleton } from "./ReportSkeleton"
import { ReportStatus } from "./ReportStatus"

/** Laporan hari ini (SPEC C.2 langkah 3). */
export function ReportPage() {
  const logQuery = useTodayLog()
  const vehiclesQuery = useVehicles()
  const { plate: selectedPlate, setPlate } = useSelectedVehicle()
  const [pickerOpen, setPickerOpen] = useState(false)

  const log = logQuery.data?.log ?? null
  const { locked } = useVehicleLock({ hasLog: log !== null, queuedToday: 0 })

  // Kendaraan: dari log bila ada (terkunci), selain itu pilihan driver.
  const plate = log ? log.plate_number : selectedPlate
  const vehicle = plate
    ? vehiclesQuery.data?.find((v) => v.plate_number === plate)
    : undefined
  const slotsLocked = !log && !selectedPlate

  const slots = useSlotStates({ log, locked: slotsLocked })
  const filled = countFilled(log?.photos ?? emptyPresence)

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
    <div className="relative -mt-12 flex flex-col gap-6 px-4 pb-6">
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

      <PhotoGrid slots={slots} locked={slotsLocked} />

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

const emptyPresence = {
  odometer_start: null,
  odometer_end: null,
  fuel_from_zero: null,
  fuel_receipt: null,
}
