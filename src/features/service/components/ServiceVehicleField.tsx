import { cn } from "cn"
import { ChevronRightIcon, TruckIcon } from "lucide-react"
import { useState } from "react"

import { useVehicles, VehiclePickerDrawer } from "@/features/vehicle"

import { FieldMessage } from "./FieldMessage"

interface ServiceVehicleFieldProps {
  plate: string | null
  onChange: (plate: string) => void
  error?: string
}

/** Kendaraan yang diajukan service; pemilih yang sama dengan Laporan. */
export function ServiceVehicleField({
  plate,
  onChange,
  error,
}: ServiceVehicleFieldProps) {
  const [open, setOpen] = useState(false)
  const vehicles = useVehicles().data
  const vehicle = plate
    ? vehicles?.find((v) => v.plate_number === plate)
    : undefined

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? "service-plate-error" : undefined}
        className={cn(
          "flex w-full items-center gap-3 rounded-2xl border bg-white p-3 text-left active:bg-zinc-50",
          error ? "border-red-600" : "border-zinc-200"
        )}
      >
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-red-50 text-primary">
          <TruckIcon className="size-6" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm text-zinc-600">Jenis unit / plat</span>
          {plate ? (
            <>
              <span className="block text-lg leading-tight font-bold text-zinc-900">
                {plate}
              </span>
              {vehicle?.brand_model && (
                <span className="block truncate text-sm text-zinc-600">
                  {vehicle.brand_model}
                </span>
              )}
            </>
          ) : (
            <span className="block text-base font-semibold text-zinc-900">
              Pilih kendaraan
            </span>
          )}
        </span>
        <span className="flex shrink-0 items-center gap-1 text-base font-semibold text-primary">
          {plate ? "Ganti" : "Pilih"}
          <ChevronRightIcon className="size-5 text-zinc-500" aria-hidden />
        </span>
      </button>
      <FieldMessage id="service-plate-error" message={error} />

      <VehiclePickerDrawer
        open={open}
        onOpenChange={setOpen}
        selectedPlate={plate}
        onConfirm={onChange}
      />
    </>
  )
}
