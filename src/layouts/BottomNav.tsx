import { cn } from "cn"
import {
  ClipboardListIcon,
  UserIcon,
  WrenchIcon,
  type LucideIcon,
} from "lucide-react"
import { NavLink } from "react-router"

interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  end?: boolean
}

// Laporan di tengah (keputusan produk).
const ITEMS: NavItem[] = [
  { to: "/akun", label: "Akun", icon: UserIcon },
  { to: "/", label: "Laporan", icon: ClipboardListIcon, end: true },
  { to: "/service", label: "Service", icon: WrenchIcon },
]

interface BottomNavProps {
  /** Titik kuning di tab Laporan bila ada draf foto. */
  reportDot?: boolean
}

export function BottomNav({ reportDot = false }: BottomNavProps) {
  return (
    <nav
      aria-label="Navigasi utama"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-zinc-200 bg-white pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto grid max-w-md grid-cols-3">
        {ITEMS.map(({ to, label, icon: Icon, end }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  "flex h-16 flex-col items-center justify-center gap-1 text-[13px] font-medium",
                  isActive ? "text-primary" : "text-zinc-600"
                )
              }
            >
              <span className="relative">
                <Icon className="size-6" aria-hidden />
                {to === "/" && reportDot && (
                  <span
                    className="absolute -top-0.5 -right-1 size-2.5 rounded-full border-2 border-white bg-amber-400"
                    aria-hidden
                  />
                )}
              </span>
              {label}
              {to === "/" && reportDot && (
                <span className="sr-only">(ada foto belum disimpan)</span>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
