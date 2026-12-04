import { useState, type Dispatch, type SetStateAction } from "react"
import { toast } from "sonner"

import { useObjectUrls } from "@/shared/hooks/useObjectUrls"
import { randomId } from "@/shared/utils/id"

import { MAX_PHOTOS } from "../constants"
import { usePhotoSource } from "../hooks/usePhotoSource"
import { PHOTO_TYPE_LABEL, type PhotoTile } from "../photoTiles"
import { preparePhoto, preparePhotoError } from "../services/photoPrep"
import type { PickedPhoto } from "../types"
import { FieldMessage } from "./FieldMessage"
import { ServicePhotoGrid } from "./ServicePhotoGrid"

/**
 * Foto dokumentasi di form Ajukan: dipilih & diperkecil di HP, lalu dikirim
 * bersama `POST /service-requests`. ✕ hanya membuang dari form.
 */
export function ServicePhotoPicker({
  photos,
  onChange,
  disabled = false,
  error,
}: {
  photos: readonly PickedPhoto[]
  onChange: Dispatch<SetStateAction<PickedPhoto[]>>
  disabled?: boolean
  /** Pesan 422 `documentation_photos`. */
  error?: string
}) {
  const label = PHOTO_TYPE_LABEL.documentation
  const [processing, setProcessing] = useState(0)

  async function handleFiles(files: File[]) {
    const free = MAX_PHOTOS - photos.length - processing
    if (free <= 0) {
      toast.error(`Maksimal ${MAX_PHOTOS} foto.`)
      return
    }
    if (files.length > free) {
      toast.warning(
        `Maksimal ${MAX_PHOTOS} foto. ${files.length - free} foto tidak ditambahkan.`
      )
    }
    const accepted = files.slice(0, free)
    setProcessing((n) => n + accepted.length)
    for (const file of accepted) {
      try {
        const prepared = await preparePhoto(file, "documentation.jpg")
        onChange((prev) => [...prev, { id: randomId(), file: prepared }])
      } catch (err) {
        toast.error(preparePhotoError(err))
      }
      setProcessing((n) => n - 1)
    }
  }

  const source = usePhotoSource(label, (files) => void handleFiles(files))

  const blobs: Partial<Record<string, Blob>> = {}
  for (const p of photos) blobs[p.id] = p.file
  const urls = useObjectUrls(blobs)

  const tiles: PhotoTile[] = [
    ...photos.map((p): PhotoTile => ({
      key: p.id,
      src: urls[p.id] ?? null,
      fullSrc: urls[p.id] ?? null,
      status: "ready",
    })),
    ...Array.from({ length: processing }, (_, i): PhotoTile => ({
      key: `processing-${i}`,
      src: null,
      fullSrc: null,
      status: "processing",
    })),
  ]

  return (
    <>
      <ServicePhotoGrid
        tiles={tiles}
        label={label}
        editable={!disabled}
        canAdd={tiles.length < MAX_PHOTOS}
        onAdd={source.open}
        onRemove={(key) => onChange((prev) => prev.filter((p) => p.id !== key))}
      />
      <FieldMessage id="service-photos-error" message={error} />
      {source.elements}
    </>
  )
}
