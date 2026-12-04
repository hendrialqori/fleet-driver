import { initialOf } from "../utils"

/** Lingkaran inisial pengaju di kartu Approval. */
export function RequesterAvatar({ name }: { name: string | undefined }) {
  return (
    <span
      className="flex size-12 shrink-0 items-center justify-center rounded-full bg-red-50 text-lg font-bold text-primary"
      aria-hidden
    >
      {initialOf(name)}
    </span>
  )
}
