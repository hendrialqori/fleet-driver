import { cn } from "cn"

/** Satu baris label–nilai di kartu "Data pengajuan". `null` → "Belum diisi". */
export function DetailRow({
  label,
  value,
}: {
  label: string
  value: string | null
}) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-1.5">
      <dt className="shrink-0 text-base text-zinc-600">{label}</dt>
      <dd
        className={cn(
          "min-w-0 text-right text-base",
          value ? "font-semibold text-zinc-900" : "text-zinc-500"
        )}
      >
        {value ?? "Belum diisi"}
      </dd>
    </div>
  )
}
