import { onLogin } from "@/features/auth"
import type { PhotoField } from "@/shared/types/api"
import type { PhotoSource } from "@/shared/types/photo"
import { randomId } from "@/shared/utils/id"

import { processQueue } from "./queueProcessor"
import { enqueue, removeOtherDrivers } from "./queueStore"

export interface NewQueuePhoto {
  driverId: number
  dayKey: string
  plateNumber: string | null
  field: PhotoField
  blob: Blob
  source: PhotoSource
  takenAt: string
}

/** Masukkan foto ke antrean (tanpa langsung memproses). */
export async function enqueuePhoto(photo: NewQueuePhoto): Promise<void> {
  await enqueue({
    id: randomId(),
    kind: "photo",
    status: "pending",
    attempts: 0,
    lastError: null,
    nextAttemptAt: null,
    lastAttemptAt: null,
    createdAt: Date.now(),
    shrunk: false,
    ...photo,
  })
}

/** Picu pengiriman setelah satu/lebih item masuk. */
export function flushQueue(): Promise<void> {
  return processQueue()
}

let configured = false

/** Panggil sekali saat start: bersihkan antrean driver lain setelah login. */
export function setupUploadQueue() {
  if (configured) return
  configured = true
  onLogin((res) => {
    void removeOtherDrivers(res.driver.id).then(() => processQueue())
  })
}
