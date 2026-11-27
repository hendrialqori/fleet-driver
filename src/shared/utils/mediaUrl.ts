// URL foto dari server bersifat absolut (mis. `http://localhost:8000/storage/...`).
// Saat aplikasi dibuka lewat tunnel (ngrok), origin itu tidak bisa dijangkau HP
// dan diblokir sebagai mixed content. Bila `VITE_MEDIA_ORIGIN` diisi, URL dengan
// origin tersebut diubah jadi path relatif agar lewat proxy dev/preview Vite.
// Tidak diisi (production) → URL dikembalikan apa adanya.

const rewriteOrigin = parseOrigin(import.meta.env.VITE_MEDIA_ORIGIN)

function parseOrigin(value: string | undefined): string | null {
  if (!value) return null
  try {
    return new URL(value).origin
  } catch {
    return null
  }
}

export function toMediaUrl(url: string): string
export function toMediaUrl(url: string | null | undefined): string | null
export function toMediaUrl(url: string | null | undefined): string | null {
  if (!url) return null
  if (!rewriteOrigin) return url
  try {
    const parsed = new URL(url)
    if (parsed.origin !== rewriteOrigin) return url
    return `${parsed.pathname}${parsed.search}${parsed.hash}`
  } catch {
    // URL relatif / blob: biarkan.
    return url
  }
}
