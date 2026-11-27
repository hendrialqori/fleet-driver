import { Loader2Icon } from "lucide-react"

import { Button } from "@/components/ui/button"

interface SaveBarProps {
  draftCount: number
  /** Ada foto yang masih dikompres: tunggu sebelum Simpan. */
  processing: boolean
  saving: boolean
  onSave: () => void
}

/** Tombol "Simpan Perubahan" di atas navigasi bawah (SPEC C.1). */
export function SaveBar({
  draftCount,
  processing,
  saving,
  onSave,
}: SaveBarProps) {
  // Status antrean sudah tampil di banner kartu kendaraan; di sini hanya draf.
  const caption = processing
    ? "Memproses foto…"
    : draftCount > 0
      ? `${draftCount} foto belum disimpan`
      : null

  return (
    <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-20 -mx-4 mt-auto bg-gradient-to-t from-zinc-100 from-70% to-transparent px-4 pt-4 pb-3">
      <Button
        onClick={onSave}
        disabled={draftCount === 0 || saving || processing}
        className="h-[50px] w-full rounded-xl text-base font-semibold disabled:bg-zinc-300 disabled:text-zinc-600 disabled:opacity-100"
      >
        {saving && <Loader2Icon className="size-5 animate-spin" aria-hidden />}
        Simpan Perubahan
      </Button>
      <p
        className="min-h-7 pt-2 text-center text-sm text-zinc-600"
        aria-live="polite"
      >
        {caption}
      </p>
    </div>
  )
}
