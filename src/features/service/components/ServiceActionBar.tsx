import { cn } from "cn"
import type { ReactNode } from "react"

/**
 * Tombol utama di bawah halaman. `withNav`: menempel di atas tab bawah
 * (daftar); default: bar putih yang menempel di dasar layar (detail);
 * `inline`: tidak menempel, di akhir form (diisi dulu baru dikirim).
 */
export function ServiceActionBar({
  withNav = false,
  inline = false,
  caption,
  children,
}: {
  withNav?: boolean
  inline?: boolean
  caption?: string
  children: ReactNode
}) {
  return (
    <div
      className={cn(
        inline
          ? "mt-2 pb-[calc(1rem+env(safe-area-inset-bottom))]"
          : "sticky z-20 -mx-4 mt-auto px-4",
        !inline &&
          (withNav
            ? "bottom-[calc(4rem+env(safe-area-inset-bottom))] bg-gradient-to-t from-zinc-100 from-70% to-transparent pt-4 pb-3"
            : "bottom-0 border-t border-zinc-200 bg-white pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]")
      )}
    >
      <div className="flex gap-3">{children}</div>
      {caption && (
        <p className="pt-2 text-center text-sm text-zinc-600">{caption}</p>
      )}
    </div>
  )
}
