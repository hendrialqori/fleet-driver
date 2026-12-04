import { cn } from "cn"
import {
  BellIcon,
  ClipboardCheckIcon,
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
  /** Badge angka merah (0 = tanpa badge). */
  count?: number
  /** Keterangan pembaca layar untuk badge, mis. "belum dibaca". */
  countLabel?: string
}

interface BottomNavProps {
  /** Titik kuning di tab Laporan bila ada draf foto. */
  reportDot?: boolean
  /** Badge angka merah di tab Notifikasi (belum dibaca). */
  notificationCount?: number
  /** Menu Approval (hanya supervisor). */
  showApproval?: boolean
  /** Badge di tab Approval (`pending_approval_count`). */
  approvalCount?: number
}

const badgeText = (count: number) => (count > 9 ? "9+" : String(count))

export function BottomNav({
  reportDot = false,
  notificationCount = 0,
  showApproval = false,
  approvalCount = 0,
}: BottomNavProps) {
  // Laporan di tengah-kiri (keputusan produk); Approval sebelum Notifikasi.
  const items: NavItem[] = [
    { to: "/akun", label: "Akun", icon: UserIcon },
    { to: "/", label: "Laporan", icon: ClipboardListIcon, end: true },
    { to: "/service", label: "Service", icon: WrenchIcon },
    ...(showApproval
      ? [
          {
            to: "/approval",
            label: "Approval",
            icon: ClipboardCheckIcon,
            count: approvalCount,
            countLabel: "menunggu approve",
          },
        ]
      : []),
    {
      to: "/notifikasi",
      label: "Notifikasi",
      icon: BellIcon,
      count: notificationCount,
      countLabel: "belum dibaca",
    },
  ]

  return (
    <nav
      aria-label="Navigasi utama"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-zinc-200 bg-white pb-[env(safe-area-inset-bottom)]"
    >
      <ul
        className={cn(
          "mx-auto grid max-w-md",
          showApproval ? "grid-cols-5" : "grid-cols-4"
        )}
      >
        {items.map(({ to, label, icon: Icon, end, count = 0, countLabel }) => (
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
                {count > 0 && (
                  <span
                    className="absolute -top-2 -right-3 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-white bg-primary px-1 text-[11px] leading-none font-bold text-white"
                    aria-hidden
                  >
                    {badgeText(count)}
                  </span>
                )}
              </span>
              {label}
              {to === "/" && reportDot && (
                <span className="sr-only">(ada foto belum disimpan)</span>
              )}
              {count > 0 && (
                <span className="sr-only">
                  ({count} {countLabel})
                </span>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
