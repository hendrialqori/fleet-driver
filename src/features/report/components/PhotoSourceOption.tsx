import { cn } from "cn"
import { ChevronRightIcon, type LucideIcon } from "lucide-react"

/** Satu pilihan di drawer sumber foto. */
export function PhotoSourceOption({
  icon: Icon,
  title,
  subtitle,
  iconClassName,
  onClick,
}: {
  icon: LucideIcon
  title: string
  subtitle: string
  iconClassName: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-16 w-full items-center gap-4 rounded-2xl border border-zinc-200 bg-white px-3.5 py-3 text-left active:bg-zinc-50"
    >
      <span
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-xl",
          iconClassName
        )}
      >
        <Icon className="size-5" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-base font-bold text-zinc-900">{title}</span>
        <span className="block text-sm text-zinc-600">{subtitle}</span>
      </span>
      <ChevronRightIcon className="size-5 shrink-0 text-zinc-500" aria-hidden />
    </button>
  )
}
