import { WrenchIcon } from "lucide-react"

import { PageHeader } from "@/components/PageHeader"

/** Menu Service: hanya "Segera hadir" (keputusan produk). */
export function ServicePage() {
  return (
    <>
      <PageHeader>Service</PageHeader>
      <section className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-16">
        <span className="flex size-[72px] items-center justify-center rounded-full bg-red-50 text-primary">
          <WrenchIcon className="size-8" aria-hidden />
        </span>
        <p className="text-xl font-semibold text-zinc-900">Segera hadir</p>
      </section>
    </>
  )
}
