import { cn } from "cn"

const TOTAL = 4

/**
 * Progres "N dari 4 foto" (server + antrean, draf tidak dihitung). Segmen
 * terisi berurutan dari kiri, tidak dipetakan ke kotak tertentu.
 */
export function ReportStatus({ filled }: { filled: number }) {
  const n = Math.max(0, Math.min(TOTAL, filled))
  return (
    <div className="px-4 pt-3.5 pb-4">
      <div className="flex items-baseline justify-between">
        <p className="text-base font-semibold text-zinc-900">
          Laporan hari ini
        </p>
        <p className="text-base text-zinc-600">
          <span className="font-bold text-zinc-900">{n}</span> dari {TOTAL} foto
        </p>
      </div>
      <div
        className="mt-3 grid grid-cols-4 gap-2"
        role="progressbar"
        aria-label="Foto laporan hari ini"
        aria-valuemin={0}
        aria-valuemax={TOTAL}
        aria-valuenow={n}
        aria-valuetext={`${n} dari ${TOTAL} foto`}
      >
        {Array.from({ length: TOTAL }, (_, i) => (
          <span
            key={i}
            className={cn(
              "h-1.5 rounded-full",
              i < n ? "bg-primary" : "bg-zinc-200"
            )}
          />
        ))}
      </div>
    </div>
  )
}
