import { cn } from "cn"

import { Badge } from "@/components/ui/badge"
import type { Driver } from "@/shared/types/api"

import { isSupervisorPosition, positionLabel } from "../utils"

interface DriverPositionBadgeProps {
  driver: Driver | null
  /** `onPrimary`: di atas header merah. */
  tone?: "light" | "onPrimary"
  className?: string
}

/** Jabatan driver ("Driver" / "Supervisor Driver"); supervisor beraksen. */
export function DriverPositionBadge({
  driver,
  tone = "light",
  className,
}: DriverPositionBadgeProps) {
  const supervisor = isSupervisorPosition(driver?.position)
  const colors =
    tone === "onPrimary"
      ? supervisor
        ? "bg-white text-primary"
        : "bg-white/20 text-white"
      : supervisor
        ? "bg-red-50 text-primary"
        : "bg-zinc-100 text-zinc-700"

  return (
    <Badge
      className={cn("h-6 px-2.5 text-xs font-semibold", colors, className)}
    >
      {positionLabel(driver?.position)}
    </Badge>
  )
}
