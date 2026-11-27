import { cn } from "cn"
import { ChevronRightIcon, type LucideIcon } from "lucide-react"
import type { ReactNode } from "react"

interface AccountMenuItemProps {
  icon: LucideIcon
  label: string
  /** Isi kanan (badge, nilai). */
  trailing?: ReactNode
  onClick?: () => void
  /** Tampilkan chevron (item yang membuka sesuatu). */
  chevron?: boolean
  destructive?: boolean
  /** Kelas tambahan ikon (mis. animasi putar saat proses). */
  iconClassName?: string
  disabled?: boolean
}

/** Satu baris menu di halaman Akun; `<button>` bila bisa diketuk. */
export function AccountMenuItem({
  icon: Icon,
  label,
  trailing,
  onClick,
  chevron = false,
  destructive = false,
  iconClassName,
  disabled = false,
}: AccountMenuItemProps) {
  const content = (
    <>
      <Icon
        className={cn(
          "size-6 shrink-0",
          destructive ? "text-primary" : "text-zinc-600",
          iconClassName
        )}
        aria-hidden
      />
      <span
        className={cn(
          "min-w-0 flex-1 truncate text-left text-base",
          destructive ? "font-medium text-primary" : "text-zinc-900"
        )}
      >
        {label}
      </span>
      {trailing}
      {chevron && (
        <ChevronRightIcon
          className="size-5 shrink-0 text-zinc-500"
          aria-hidden
        />
      )}
    </>
  )

  const className = "flex min-h-14 w-full items-center gap-4 px-4 py-3"

  return onClick ? (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-busy={disabled || undefined}
      className={cn(className, "active:bg-zinc-50 disabled:active:bg-white")}
    >
      {content}
    </button>
  ) : (
    <div className={className}>{content}</div>
  )
}
