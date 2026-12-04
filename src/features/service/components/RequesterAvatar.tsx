import { initialOf } from "../utils"

/** Lingkaran inisial pengaju di kartu Approval. */
export function RequesterAvatar({ name }: { name: string | undefined }) {
  return (
    <span
      className="flex size-12 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-lg font-bold text-zinc-900"
      aria-hidden
    >
      {initialOf(name)}
    </span>
  )
}
