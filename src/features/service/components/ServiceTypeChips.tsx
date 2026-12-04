import type { ServiceType } from "@/shared/types/api"

/**
 * Chip label jenis service (urutan dari server). Tint merah muda lebih lembut
 * dari pill "Ditolak" agar tidak tertukar.
 */
export function ServiceTypeChips({ types }: { types: ServiceType[] }) {
  if (types.length === 0) return null
  return (
    <ul className="flex flex-wrap gap-2" aria-label="Jenis service">
      {types.map((t) => (
        <li
          key={t.value}
          className="rounded-full bg-red-50/60 px-3 py-1 text-sm text-red-700/85 ring-1 ring-red-100/70 ring-inset"
        >
          {t.label}
        </li>
      ))}
    </ul>
  )
}
