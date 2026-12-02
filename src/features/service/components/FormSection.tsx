import type { ReactNode } from "react"

import { CARD_CLASS } from "../constants"

/** Kartu bagian form dengan judul (dan keterangan abu-abu, mis. "(opsional)"). */
export function FormSection({
  title,
  hint,
  children,
}: {
  title: string
  hint?: string
  children: ReactNode
}) {
  return (
    <section className={CARD_CLASS}>
      <h2 className="text-lg font-bold text-zinc-900">
        {title}
        {hint && <span className="font-normal text-zinc-500"> {hint}</span>}
      </h2>
      <div className="pt-3">{children}</div>
    </section>
  )
}
