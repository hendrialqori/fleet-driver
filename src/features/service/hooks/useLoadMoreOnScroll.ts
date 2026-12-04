import { useEffect, useRef } from "react"

/**
 * Infinite scroll: `onLoadMore` dipanggil saat elemen penanda (ref) mendekati
 * layar. `enabled` = masih ada halaman berikutnya dan tidak sedang memuat;
 * setiap kali kembali `true`, penanda diamati ulang sehingga halaman
 * berikutnya ikut dimuat bila penanda masih terlihat.
 */
export function useLoadMoreOnScroll<T extends Element>(
  enabled: boolean,
  onLoadMore: () => void
) {
  const ref = useRef<T>(null)
  const callback = useRef(onLoadMore)

  useEffect(() => {
    callback.current = onLoadMore
  })

  useEffect(() => {
    const el = ref.current
    if (!el || !enabled || typeof IntersectionObserver === "undefined") return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) callback.current()
      },
      { rootMargin: "0px 0px 400px 0px" }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [enabled])

  return ref
}
