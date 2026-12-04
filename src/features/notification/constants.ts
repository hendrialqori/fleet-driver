import {
  BellIcon,
  CheckIcon,
  WrenchIcon,
  XIcon,
  type LucideIcon,
} from "lucide-react"

export interface NotificationStyle {
  icon: LucideIcon
  /** Warna kotak ikon. */
  tone: string
}

/** Ikon per `type` dari server (desain: disetujui hijau, service baru biru). */
const STYLES = new Map<string, NotificationStyle>([
  [
    "service_request_submitted",
    { icon: WrenchIcon, tone: "bg-blue-100 text-blue-700" },
  ],
  [
    "service_request_approved",
    { icon: CheckIcon, tone: "bg-green-100 text-green-700" },
  ],
  [
    "service_request_rejected",
    { icon: XIcon, tone: "bg-red-100 text-red-700" },
  ],
])

/** Type yang belum dikenal app (server bisa menambah type baru). */
const DEFAULT_STYLE: NotificationStyle = {
  icon: BellIcon,
  tone: "bg-zinc-100 text-zinc-700",
}

export function notificationStyle(type: string): NotificationStyle {
  return STYLES.get(type) ?? DEFAULT_STYLE
}

/** Badge belum dibaca diperbarui berkala selama app terbuka & terlihat. */
export const UNREAD_POLL_MS = 30_000
