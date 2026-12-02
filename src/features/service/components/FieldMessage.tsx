/** Pesan error di bawah field (422 dari server atau validasi lokal). */
export function FieldMessage({
  id,
  message,
}: {
  id: string
  message?: string
}) {
  if (!message) return null
  return (
    <p id={id} className="pt-1.5 text-sm text-red-700">
      {message}
    </p>
  )
}
