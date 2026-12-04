import type { ServicePhotoType, ServiceRequest } from "@/shared/types/api"

import { usePhotoSource } from "../hooks/usePhotoSource"
import { useServicePhotos } from "../hooks/useServicePhotos"
import { PHOTO_TYPE_LABEL } from "../photoTiles"
import { ServicePhotoGrid } from "./ServicePhotoGrid"

/**
 * Grid foto yang bisa diubah pada pengajuan yang sudah ada: Tambah langsung
 * upload (per foto), ✕ langsung dihapus. Hanya dipasang bila detail lengkap
 * (`request.photos` ada) dan hak akses mengizinkan.
 */
export function ServicePhotoManager({
  request,
  type,
}: {
  request: ServiceRequest
  type: ServicePhotoType
}) {
  const label = PHOTO_TYPE_LABEL[type]
  const photos = useServicePhotos(request, type)
  const source = usePhotoSource(label, photos.add)

  return (
    <>
      <ServicePhotoGrid
        tiles={photos.tiles}
        label={label}
        editable
        canAdd={photos.canAdd}
        onAdd={source.open}
        onRemove={photos.remove}
        onRetry={photos.retry}
      />
      {source.elements}
    </>
  )
}
