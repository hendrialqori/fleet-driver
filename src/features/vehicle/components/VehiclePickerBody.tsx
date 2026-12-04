import { cn } from "cn"
import { CheckIcon, MapPinIcon, SearchIcon, XIcon } from "lucide-react"
import { useId, useMemo, useState } from "react"

import { Button } from "@/components/ui/button"
import { DrawerClose, DrawerTitle } from "@/components/ui/drawer"
import { Skeleton } from "@/components/ui/skeleton"
import type { Vehicle } from "@/shared/types/api"

import { useVehicles } from "../hooks/useVehicles"
import { VehicleThumb } from "./VehicleThumb"

/** Abaikan spasi & huruf besar/kecil: "kb8082" cocok dengan "KB 8082 CG". */
const normalize = (s: string) => s.toLowerCase().replace(/\s+/g, "")

interface SearchEntry {
  vehicle: Vehicle
  plate: string
  brand: string
}

/** Teks pencarian dinormalisasi sekali per daftar, bukan setiap ketikan. */
function buildSearchIndex(vehicles: readonly Vehicle[]): SearchEntry[] {
  return vehicles.map((vehicle) => ({
    vehicle,
    plate: normalize(vehicle.plate_number),
    brand: normalize(vehicle.brand_model),
  }))
}

function searchVehicles(index: SearchEntry[], query: string): Vehicle[] {
  const q = normalize(query)
  if (!q) return index.map((e) => e.vehicle)
  return index
    .filter((e) => e.plate.includes(q) || e.brand.includes(q))
    .map((e) => e.vehicle)
}

export function VehiclePickerBody({
  selectedPlate,
  onConfirm,
}: {
  selectedPlate: string | null
  onConfirm: (plate: string) => void
}) {
  const vehiclesQuery = useVehicles()
  const [query, setQuery] = useState("")
  const [choice, setChoice] = useState<string | null>(selectedPlate)
  const searchId = useId()
  const radioName = useId()

  const vehicles = vehiclesQuery.data
  const index = useMemo(() => buildSearchIndex(vehicles ?? []), [vehicles])
  const results = useMemo(() => searchVehicles(index, query), [index, query])

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div
        className="mx-auto mt-3 h-1 w-10 shrink-0 rounded-full bg-zinc-300"
        aria-hidden
      />
      <div className="flex items-center justify-between px-5 pt-4">
        <DrawerTitle className="font-sans text-xl font-bold text-zinc-900">
          Pilih kendaraan
        </DrawerTitle>
        <DrawerClose
          aria-label="Tutup"
          className="-mr-2 flex size-11 items-center justify-center rounded-full text-zinc-700 active:bg-zinc-100"
        >
          <XIcon className="size-6" />
        </DrawerClose>
      </div>

      <div className="px-5 pt-4">
        <label htmlFor={searchId} className="sr-only">
          Cari no polisi atau merk
        </label>
        <div className="relative">
          <SearchIcon
            className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-zinc-500"
            aria-hidden
          />
          <input
            id={searchId}
            type="search"
            inputMode="search"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            placeholder="Cari no polisi atau merk"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="h-12 w-full rounded-xl border border-zinc-200 bg-white pr-4 pl-12 text-[16px] outline-none placeholder:text-zinc-500 focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/20 [&::-webkit-search-cancel-button]:hidden"
          />
        </div>
        {vehicles && (
          <p className="pt-4 pb-1 text-sm text-zinc-600" aria-live="polite">
            {results.length} kendaraan
          </p>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-3">
        {vehiclesQuery.isPending ? (
          <div className="flex flex-col gap-3 px-2 pt-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex items-center gap-4 py-2">
                <Skeleton className="size-[52px] rounded-xl" />
                <div className="flex flex-1 flex-col gap-2">
                  <Skeleton className="h-5 w-32" />
                  <Skeleton className="h-4 w-44" />
                </div>
              </div>
            ))}
          </div>
        ) : !vehicles ? (
          <div className="flex flex-col items-center gap-3 px-4 py-10 text-center">
            <p className="text-base text-zinc-700">
              Daftar kendaraan belum bisa dimuat. Periksa sinyal lalu coba lagi.
            </p>
            <Button
              variant="outline"
              className="h-11 rounded-xl px-4"
              onClick={() => vehiclesQuery.refetch()}
            >
              Coba lagi
            </Button>
          </div>
        ) : results.length === 0 ? (
          <p className="px-4 py-10 text-center text-base text-zinc-700">
            Kendaraan tidak ditemukan. Cek lagi no polisinya, atau hubungi
            admin.
          </p>
        ) : (
          <ul
            className="flex flex-col gap-1"
            role="radiogroup"
            aria-label="Kendaraan"
          >
            {results.map((vehicle) => {
              const checked = choice === vehicle.plate_number
              return (
                <li
                  key={vehicle.id}
                  // Baris di luar layar tidak di-layout/paint (armada bisa banyak).
                  className="[contain-intrinsic-size:auto_80px] [content-visibility:auto]"
                >
                  <label
                    className={cn(
                      "flex cursor-pointer items-center gap-4 rounded-2xl border px-3 py-3 transition-colors",
                      checked
                        ? "border-primary bg-red-50"
                        : "border-transparent active:bg-zinc-50"
                    )}
                  >
                    <input
                      type="radio"
                      name={radioName}
                      value={vehicle.plate_number}
                      checked={checked}
                      onChange={() => setChoice(vehicle.plate_number)}
                      className="peer sr-only"
                    />
                    <VehicleThumb
                      photoUrl={vehicle.photo_url}
                      className="size-[52px]"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-lg leading-tight font-bold text-zinc-900">
                        {vehicle.plate_number}
                      </span>
                      <span className="block truncate text-base text-zinc-600">
                        {vehicle.brand_model}
                      </span>
                      <span className="flex items-center gap-1.5 text-sm text-zinc-600">
                        <MapPinIcon className="size-4 shrink-0" aria-hidden />
                        <span className="truncate">
                          {vehicle.location?.name ?? "Tanpa lokasi"}
                        </span>
                      </span>
                    </span>
                    <span
                      className={cn(
                        "flex size-6 shrink-0 items-center justify-center rounded-full border-2 peer-focus-visible:ring-3 peer-focus-visible:ring-primary/30",
                        checked
                          ? "border-primary bg-primary text-white"
                          : "border-zinc-300"
                      )}
                      aria-hidden
                    >
                      {checked && (
                        <CheckIcon className="size-4" strokeWidth={3} />
                      )}
                    </span>
                  </label>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      <div className="shrink-0 border-t border-zinc-200 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
        <Button
          className="h-[50px] w-full rounded-xl text-base font-semibold"
          disabled={!choice}
          onClick={() => choice && onConfirm(choice)}
        >
          {choice ? `Pakai ${choice}` : "Pilih kendaraan"}
        </Button>
      </div>
    </div>
  )
}
