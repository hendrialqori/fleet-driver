import { api } from "@/shared/lib/api"

/**
 * Ambil foto server sebagai Blob untuk diunduh. URL dijadikan absolut agar
 * tidak digabung dengan baseURL API; request ini tidak membawa token
 * (lihat `isApiRequest` di api.ts). Gagal bila server foto tidak
 * mengizinkan CORS atau sedang offline tanpa salinan di cache.
 */
export async function fetchPhotoBlob(url: string): Promise<Blob> {
  const absolute = new URL(url, window.location.href).href
  const res = await api.get<Blob>(absolute, {
    responseType: "blob",
    headers: { Accept: "image/*" },
  })
  return res.data
}
