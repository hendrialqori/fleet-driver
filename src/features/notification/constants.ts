import {
  CheckIcon,
  ClipboardListIcon,
  CloudOffIcon,
  DownloadIcon,
  GaugeIcon,
  WrenchIcon,
  type LucideIcon,
} from "lucide-react"

import type { NotificationKind } from "./types"

/** Ikon + warna kotak ikon per jenis notifikasi (desain). */
export const NOTIFICATION_STYLE: Record<
  NotificationKind,
  { icon: LucideIcon; tone: string }
> = {
  service_approved: { icon: CheckIcon, tone: "bg-green-100 text-green-700" },
  service_new: { icon: WrenchIcon, tone: "bg-blue-100 text-blue-700" },
  upload_pending: { icon: CloudOffIcon, tone: "bg-amber-100 text-amber-700" },
  odometer_missing: { icon: GaugeIcon, tone: "bg-red-50 text-primary" },
  report_complete: {
    icon: ClipboardListIcon,
    tone: "bg-zinc-100 text-zinc-700",
  },
  app_update: { icon: DownloadIcon, tone: "bg-zinc-100 text-zinc-700" },
}
