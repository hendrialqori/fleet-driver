import type { ReactNode } from "react"

/** Header putih untuk halaman selain Laporan (Service, Akun). */
export function PageHeader({ children }: { children: ReactNode }) {
  return (
    <header className="border-b border-zinc-200 bg-white px-5 pt-[env(safe-area-inset-top)]">
      <h1 className="flex h-16 items-center text-2xl font-bold text-zinc-900">
        {children}
      </h1>
    </header>
  )
}
