import { cn } from "cn"
import { CheckIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"

import { useServiceTypes } from "../hooks/useServiceTypes"
import { FieldMessage } from "./FieldMessage"

interface ServiceTypeChecklistProps {
  value: string[]
  onChange: (value: string[]) => void
  error?: string
}

/**
 * Checkbox jenis service dari `GET /service-types`. Gagal dimuat → pesan +
 * "Coba lagi" tanpa memblokir form (jenis service opsional).
 */
export function ServiceTypeChecklist({
  value,
  onChange,
  error,
}: ServiceTypeChecklistProps) {
  const query = useServiceTypes()

  function toggle(type: string, checked: boolean) {
    onChange(checked ? [...value, type] : value.filter((v) => v !== type))
  }

  if (query.isPending) {
    return (
      <div className="flex flex-col gap-2" aria-busy>
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-12 rounded-xl" />
        ))}
      </div>
    )
  }

  if (!query.data) {
    return (
      <div className="flex flex-col items-start gap-3 rounded-xl bg-zinc-50 p-4">
        <p className="text-base text-zinc-700">
          Jenis service belum bisa dimuat. Pengajuan tetap bisa dikirim tanpa
          jenis service.
        </p>
        <Button
          type="button"
          variant="outline"
          className="h-11 rounded-xl px-4"
          onClick={() => void query.refetch()}
        >
          Coba lagi
        </Button>
      </div>
    )
  }

  return (
    <>
      <ul className="flex flex-col gap-2">
        {query.data.map((type) => {
          const checked = value.includes(type.value)
          return (
            <li key={type.value}>
              <label
                className={cn(
                  "flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border px-4 py-2.5 text-base text-zinc-900",
                  checked
                    ? "border-primary bg-red-50"
                    : "border-zinc-200 bg-white active:bg-zinc-50"
                )}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(e) => toggle(type.value, e.target.checked)}
                  className="peer sr-only"
                />
                <span
                  className={cn(
                    "flex size-6 shrink-0 items-center justify-center rounded-md border-2 peer-focus-visible:ring-3 peer-focus-visible:ring-primary/30",
                    checked
                      ? "border-primary bg-primary text-white"
                      : "border-zinc-300 bg-white"
                  )}
                  aria-hidden
                >
                  {checked && <CheckIcon className="size-4" strokeWidth={3} />}
                </span>
                {type.label}
              </label>
            </li>
          )
        })}
      </ul>
      <FieldMessage id="service-types-error" message={error} />
    </>
  )
}
