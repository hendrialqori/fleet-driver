import { useEffect, useMemo } from "react"

// Registry object URL per Blob dengan reference counting. URL dibuat sekali per
// Blob (boleh dipakai beberapa komponen sekaligus) dan di-`revokeObjectURL`
// begitu tidak ada pemakai lagi. Revoke ditunda satu tick agar pasang-lepas
// effect di StrictMode tidak mematikan URL yang masih dipakai.

const urls = new Map<Blob, string>()
const refCounts = new Map<Blob, number>()

function urlFor(blob: Blob): string {
  let url = urls.get(blob)
  if (!url) {
    url = URL.createObjectURL(blob)
    urls.set(blob, url)
  }
  return url
}

function retain(blob: Blob) {
  refCounts.set(blob, (refCounts.get(blob) ?? 0) + 1)
}

function release(blob: Blob) {
  const next = (refCounts.get(blob) ?? 1) - 1
  if (next > 0) {
    refCounts.set(blob, next)
    return
  }
  refCounts.delete(blob)
  setTimeout(() => {
    if (refCounts.has(blob)) return
    const url = urls.get(blob)
    if (url) URL.revokeObjectURL(url)
    urls.delete(blob)
  }, 0)
}

/** Object URL untuk pratinjau lokal sekumpulan Blob, dengan pembersihan otomatis. */
export function useObjectUrls<K extends string>(
  blobs: Partial<Record<K, Blob>>
): Partial<Record<K, string>> {
  const result = useMemo(() => {
    const map: Partial<Record<K, string>> = {}
    for (const key of Object.keys(blobs) as K[]) {
      const blob = blobs[key]
      if (blob) map[key] = urlFor(blob)
    }
    return map
  }, [blobs])

  useEffect(() => {
    const list = Object.values(blobs).filter(
      (b): b is Blob => b instanceof Blob
    )
    list.forEach(retain)
    return () => list.forEach(release)
  }, [blobs])

  return result
}
