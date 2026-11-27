import { cn } from "cn"
import type { LucideIcon } from "lucide-react"

/** Satu pilihan di drawer sumber foto. */
export function PhotoSourceOption({
  icon: Icon,
  title,
  iconClassName,
  onClick,
}: {
  icon: LucideIcon
  title: string
  iconClassName: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-14 w-full items-center gap-4 rounded-2xl border border-zinc-200 bg-white px-3.5 py-2.5 text-left active:bg-zinc-50"
    >
      <span
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-xl",
          iconClassName
        )}
      >
        <Icon className="size-5" aria-hidden />
      </span>
      <span className="min-w-0 flex-1 text-base font-bold text-zinc-900">
        {title}
      </span>
    </button>
  )
}
