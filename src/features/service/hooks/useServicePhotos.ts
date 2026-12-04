import { useQueryClient } from "@tanstack/react-query"
import { useRef, useState } from "react"
import { toast } from "sonner"

import { useAuth } from "@/features/auth"
import { useObjectUrls } from "@/shared/hooks/useObjectUrls"
import { isApiError } from "@/shared/lib/api"
import { queryKeys } from "@/shared/lib/queryKeys"
import type {
  ServicePhoto,
  ServicePhotoType,
  ServiceRequest,
} from "@/shared/types/api"
import { randomId } from "@/shared/utils/id"
import { toMediaUrl } from "@/shared/utils/mediaUrl"

import { MAX_PHOTOS } from "../constants"
import type { PhotoTile } from "../photoTiles"
import { preparePhoto, preparePhotoError } from "../services/photoPrep"
import { deleteServicePhoto, uploadServicePhoto } from "../services/serviceApi"
import { errorMessage, isGoneOrForbidden } from "../utils"

type UploadStatus = "queued" | "processing" | "uploading" | "failed"

interface Upload {
  id: string
  status: UploadStatus
  progress: number
  /** Hasil kompres (pratinjau); `null` sebelum diproses. */
  file: File | null
  error?: string
}

interface UploadSource {
  file: File
  /** Sudah diperkecil di HP. */
  prepared: boolean
  /** Sudah dikompres ulang lebih kecil setelah 413. */
  shrunk: boolean
}

const SERVER_PREFIX = "s"
const UPLOAD_PREFIX = "u"

function withPhoto(
  request: ServiceRequest,
  type: ServicePhotoType,
  change: (photos: ServicePhoto[]) => ServicePhoto[]
): ServiceRequest {
  const photos = request.photos
  if (!photos) return request
  const next = change(photos[type])
  return {
    ...request,
    photos: { ...photos, [type]: next },
    photo_counts: { ...request.photo_counts, [type]: next.length },
  }
}

/**
 * Foto dokumentasi / bukti service pada pengajuan yang sudah ada. Tambah →
 * diperkecil di HP lalu diupload satu per satu (satu foto per request,
 * berurutan) dengan progres; gagal → "Ulangi" per foto (sinyal di bengkel
 * sering putus). ✕ → langsung `DELETE`. Detail diperbarui dari respons
 * (setQueryData). Antrean ini hanya di memori: tertutup = hilang.
 */
export function useServicePhotos(
  request: ServiceRequest,
  type: ServicePhotoType
) {
  const driverId = useAuth()?.driver.id ?? 0
  const queryClient = useQueryClient()
  const requestId = request.id
  const detailKey = queryKeys.serviceRequest(driverId, requestId)

  const [uploads, setUploads] = useState<Upload[]>([])
  const [deleting, setDeleting] = useState<ReadonlySet<number>>(() => new Set())
  const sources = useRef(new Map<string, UploadSource>())
  const chain = useRef<Promise<void>>(Promise.resolve())

  const serverPhotos = request.photos?.[type] ?? []

  const patch = (id: string, change: Partial<Upload>) =>
    setUploads((prev) =>
      prev.map((u) => (u.id === id ? { ...u, ...change } : u))
    )

  const drop = (id: string) => {
    sources.current.delete(id)
    setUploads((prev) => prev.filter((u) => u.id !== id))
  }

  const setProgress = (id: string, progress: number) =>
    setUploads((prev) =>
      prev.some((u) => u.id === id && u.progress !== progress)
        ? prev.map((u) => (u.id === id ? { ...u, progress } : u))
        : prev
    )

  const refreshLists = () =>
    queryClient.invalidateQueries({
      queryKey: queryKeys.serviceRequestLists(driverId),
    })

  const refreshDetail = () =>
    queryClient.invalidateQueries({ queryKey: detailKey })

  const updateDetail = (change: (photos: ServicePhoto[]) => ServicePhoto[]) => {
    queryClient.setQueryData<ServiceRequest>(
      detailKey,
      (data) => data && withPhoto(data, type, change)
    )
    void refreshLists()
  }

  const fail = (id: string, message: string) => {
    patch(id, { status: "failed", error: message })
    // Satu toast untuk beberapa foto yang gagal bersamaan (mis. sinyal putus).
    toast.error(message, { id: `service-photo-${requestId}-${type}` })
  }

  /** Perkecil di HP (sekali; `smaller` setelah 413). `null` = gagal/batal. */
  const prepare = async (
    id: string,
    smaller: boolean
  ): Promise<File | null> => {
    const source = sources.current.get(id)
    if (!source) return null // dibatalkan
    if (source.prepared && !smaller) return source.file
    patch(id, { status: "processing" })
    let file: File
    try {
      file = await preparePhoto(source.file, `${type}.jpg`, smaller)
    } catch (error) {
      fail(id, preparePhotoError(error))
      return null
    }
    if (!sources.current.has(id)) return null
    sources.current.set(id, {
      file,
      prepared: true,
      shrunk: source.shrunk || smaller,
    })
    patch(id, { file })
    return file
  }

  const upload = (id: string, file: File) => {
    patch(id, { status: "uploading", progress: 0 })
    return uploadServicePhoto(requestId, type, file, (p) =>
      setProgress(id, p)
    ).then(
      (photo) => ({ photo, error: null }),
      (error: unknown) => ({ photo: null, error })
    )
  }

  const send = async (id: string): Promise<void> => {
    let file = await prepare(id, false)
    if (!file) return
    let result = await upload(id, file)
    // 413: kompres ulang lebih kecil, coba sekali lagi.
    if (
      isApiError(result.error) &&
      result.error.kind === "too_large" &&
      !sources.current.get(id)?.shrunk
    ) {
      file = await prepare(id, true)
      if (!file) return
      result = await upload(id, file)
    }
    const { photo, error } = result
    if (photo) {
      drop(id)
      updateDetail((photos) => [...photos, photo])
      return
    }
    fail(id, errorMessage(error, "Foto gagal dikirim."))
    // 403/404/422 (mis. status berubah, sudah 4 foto): muat ulang detail.
    if (
      isApiError(error) &&
      (error.kind === "validation" || isGoneOrForbidden(error))
    ) {
      void refreshDetail()
    }
  }

  const enqueue = (id: string) => {
    chain.current = chain.current.then(() => send(id)).catch(() => {})
  }

  /** Foto baru dari kamera/galeri (yang melebihi batas diabaikan). */
  function add(files: File[]) {
    const free = MAX_PHOTOS - serverPhotos.length - uploads.length
    if (free <= 0) {
      toast.error(`Maksimal ${MAX_PHOTOS} foto.`)
      return
    }
    if (files.length > free) {
      toast.warning(
        `Maksimal ${MAX_PHOTOS} foto. ${files.length - free} foto tidak ditambahkan.`
      )
    }
    const added: Upload[] = files.slice(0, free).map((file) => {
      const id = randomId()
      sources.current.set(id, { file, prepared: false, shrunk: false })
      return { id, status: "queued", progress: 0, file: null }
    })
    setUploads((prev) => [...prev, ...added])
    for (const item of added) enqueue(item.id)
  }

  function retry(key: string) {
    const id = key.slice(UPLOAD_PREFIX.length)
    if (!sources.current.has(id)) return
    patch(id, { status: "queued", error: undefined, progress: 0 })
    enqueue(id)
  }

  function removeServerPhoto(photoId: number) {
    if (deleting.has(photoId)) return
    setDeleting((prev) => new Set(prev).add(photoId))
    void deleteServicePhoto(requestId, photoId)
      .then(
        () => updateDetail((photos) => photos.filter((p) => p.id !== photoId)),
        (error: unknown) => {
          toast.error(errorMessage(error, "Foto belum bisa dihapus."))
          if (
            isApiError(error) &&
            (error.kind === "validation" || isGoneOrForbidden(error))
          ) {
            void refreshDetail()
          }
        }
      )
      .then(() =>
        setDeleting((prev) => {
          const next = new Set(prev)
          next.delete(photoId)
          return next
        })
      )
  }

  /** ✕: hapus foto server, atau buang foto lokal yang gagal / menunggu. */
  function remove(key: string) {
    if (key.startsWith(SERVER_PREFIX)) {
      removeServerPhoto(Number(key.slice(SERVER_PREFIX.length)))
    } else {
      drop(key.slice(UPLOAD_PREFIX.length))
    }
  }

  const previewBlobs: Partial<Record<string, Blob>> = {}
  for (const u of uploads) if (u.file) previewBlobs[u.id] = u.file
  const previews = useObjectUrls(previewBlobs)

  const tiles: PhotoTile[] = [
    ...serverPhotos.map((p): PhotoTile => ({
      key: `${SERVER_PREFIX}${p.id}`,
      src: toMediaUrl(p.thumbnail_url),
      fullSrc: toMediaUrl(p.url),
      status: deleting.has(p.id) ? "deleting" : "ready",
    })),
    ...uploads.map((u): PhotoTile => ({
      key: `${UPLOAD_PREFIX}${u.id}`,
      src: previews[u.id] ?? null,
      fullSrc: null,
      status: u.status,
      progress: u.progress,
      error: u.error,
    })),
  ]

  return {
    tiles,
    /** Masih ada tempat untuk foto baru (server + lokal < maks). */
    canAdd: serverPhotos.length + uploads.length < MAX_PHOTOS,
    add,
    remove,
    retry,
  }
}
