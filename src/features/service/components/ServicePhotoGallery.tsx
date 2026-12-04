import type { ServicePhotoType, ServiceRequest } from "@/shared/types/api"
import { toMediaUrl } from "@/shared/utils/mediaUrl"

import { PHOTO_TYPE_LABEL, type PhotoTile } from "../photoTiles"
import { photoCount } from "../utils"
import { ServicePhotoGrid } from "./ServicePhotoGrid"

/**
 * Grid foto hanya-baca. Saat detail masih berupa data daftar (tanpa
 * `photos`), tampil kotak placeholder sejumlah `photo_counts`.
 */
export function ServicePhotoGallery({
  request,
  type,
}: {
  request: ServiceRequest
  type: ServicePhotoType
}) {
  const photos = request.photos?.[type]
  const tiles: PhotoTile[] = (photos ?? []).map((p) => ({
    key: String(p.id),
    src: toMediaUrl(p.thumbnail_url),
    fullSrc: toMediaUrl(p.url),
    status: "ready",
  }))

  return (
    <ServicePhotoGrid
      tiles={tiles}
      label={PHOTO_TYPE_LABEL[type]}
      skeletonCount={photos ? 0 : photoCount(request, type)}
    />
  )
}
