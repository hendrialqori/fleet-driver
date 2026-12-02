import { cn } from "cn"
import type { ReactNode } from "react"

/**
 * Tombol utama yang menempel di bawah layar. `withNav`: di atas tab bawah
 * (daftar); tanpa itu: bar putih di dasar layar (form & detail).
 */
export function ServiceActionBar({
  withNav = false,
  caption,
  children,
}: {
  withNav?: boolean
  caption?: string
  children: ReactNode
}) {
  return (
    <div
      className={cn(
        "sticky z-20 -mx-4 mt-auto px-4",
        withNav
          ? "bottom-[calc(4rem+env(safe-area-inset-bottom))] bg-gradient-to-t from-zinc-100 from-70% to-transparent pt-4 pb-3"
          : "bottom-0 border-t border-zinc-200 bg-white pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]"
      )}
    >
      <div className="flex gap-3">{children}</div>
      {caption && (
        <p className="pt-2 text-center text-sm text-zinc-600">{caption}</p>
      )}
    </div>
  )
}
