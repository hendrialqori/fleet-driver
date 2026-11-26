import { SearchIcon, TruckIcon } from "lucide-react"

import { Button } from "@/components/ui/button"

/** Kartu saat log hari ini belum ada dan kendaraan belum dipilih. */
export function EmptyVehicleCard({ onPick }: { onPick: () => void }) {
  return (
    <section className="flex flex-col items-center rounded-2xl bg-white px-4 pt-5 pb-4 text-center shadow-[0_4px_16px_rgba(0,0,0,0.08)]">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-red-50 text-primary">
        <TruckIcon className="size-7" aria-hidden />
      </span>
      <h2 className="mt-4 text-xl font-bold text-zinc-900">
        Belum pilih kendaraan
      </h2>
      <p className="mt-1 text-base text-zinc-600">
        Pilih mobil yang kamu bawa hari ini untuk mulai laporan.
      </p>
      <Button
        onClick={onPick}
        className="mt-4 h-[50px] w-full gap-2 rounded-xl text-base font-semibold"
      >
        <SearchIcon className="size-5" aria-hidden />
        Pilih kendaraan
      </Button>
    </section>
  )
}
