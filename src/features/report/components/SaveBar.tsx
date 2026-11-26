import { Loader2Icon } from "lucide-react"

import { Button } from "@/components/ui/button"

interface SaveBarProps {
  draftCount: number
  /** Item antrean yang belum terkirim. */
  queuedCount: number
  saving: boolean
  onSave: () => void
}

/** Tombol "Simpan Perubahan" di atas navigasi bawah (SPEC C.1). */
export function SaveBar({
  draftCount,
  queuedCount,
  saving,
  onSave,
}: SaveBarProps) {
  const caption =
    draftCount > 0
      ? `${draftCount} foto belum disimpan`
      : queuedCount > 0
        ? `${queuedCount} foto menunggu sinyal`
        : "Semua foto sudah disimpan"

  return (
    <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-20 -mx-4 mt-auto bg-gradient-to-t from-zinc-100 from-70% to-transparent px-4 pt-4 pb-3">
      <Button
        onClick={onSave}
        disabled={draftCount === 0 || saving}
        className="h-[50px] w-full rounded-xl text-base font-semibold disabled:bg-zinc-300 disabled:text-zinc-600 disabled:opacity-100"
      >
        {saving && <Loader2Icon className="size-5 animate-spin" aria-hidden />}
        Simpan Perubahan
      </Button>
      <p className="pt-2 text-center text-sm text-zinc-600" aria-live="polite">
        {caption}
      </p>
    </div>
  )
}
