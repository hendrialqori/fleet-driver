// Simpan Blob sebagai file di HP lewat `<a download>` (Android: folder
// Download; iOS: dialog unduh). Object URL dilepas setelah unduhan dimulai.

export function saveBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  a.rel = "noopener"
  a.style.display = "none"
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
