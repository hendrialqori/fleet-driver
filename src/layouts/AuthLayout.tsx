import { Outlet } from "react-router"

import hornbill from "@/assets/hornbill-white.png"

/** Layout login: hero merah dengan logo PB1 + konten putih. */
export function AuthLayout() {
  return (
    <div className="flex min-h-svh flex-col bg-white text-zinc-900">
      <header className="relative overflow-hidden bg-primary pt-[env(safe-area-inset-top)] text-white">
        <img
          src={hornbill}
          alt=""
          aria-hidden
          className="pointer-events-none absolute -right-24 -bottom-4 h-[300px] w-auto select-none"
        />
        <div className="relative mx-auto flex max-w-md flex-col px-6 pt-20 pb-8">
          <span className="flex size-[72px] items-center justify-center rounded-full bg-white shadow-md">
            <img
              src="/logo-pb1.png"
              alt="Logo CV. Putra Borneo Satu"
              className="size-[68px] rounded-full"
            />
          </span>
          <p className="mt-5 text-base text-white/90">CV. Putra Borneo Satu</p>
          <p className="text-[26px] leading-tight font-bold">Fleet Driver</p>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-6 pt-7 pb-[calc(1rem+env(safe-area-inset-bottom))]">
        <Outlet />
      </main>
    </div>
  )
}
