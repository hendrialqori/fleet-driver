import { cn } from "cn"
import {
  BellIcon,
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
  { to: "/notifikasi", label: "Notifikasi", icon: BellIcon },
]

interface BottomNavProps {
  /** Titik kuning di tab Laporan bila ada draf foto. */
  reportDot?: boolean
  /** Badge angka merah di tab Notifikasi (belum dibaca). */
  notificationCount?: number
}

export function BottomNav({
  reportDot = false,
  notificationCount = 0,
}: BottomNavProps) {
  const badge = notificationCount > 9 ? "9+" : String(notificationCount)
  return (
    <nav
      aria-label="Navigasi utama"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-zinc-200 bg-white pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto grid max-w-md grid-cols-4">
        {ITEMS.map(({ to, label, icon: Icon, end }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  "flex h-16 flex-col items-center justify-center gap-1 text-xs font-medium",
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
                {to === "/notifikasi" && notificationCount > 0 && (
                  <span
                    className="absolute -top-2 -right-3 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-white bg-primary px-1 text-[11px] leading-none font-bold text-white"
                    aria-hidden
                  >
                    {badge}
                  </span>
                )}
              </span>
              {label}
              {to === "/" && reportDot && (
                <span className="sr-only">(ada foto belum disimpan)</span>
              )}
              {to === "/notifikasi" && notificationCount > 0 && (
                <span className="sr-only">
                  ({notificationCount} belum dibaca)
                </span>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
