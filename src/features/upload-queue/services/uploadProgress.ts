// Progres upload per item (0–100), hanya di memori (SPEC C.5).

type Progress = Readonly<Record<string, number>>

const listeners = new Set<() => void>()
let progress: Progress = {}

export function getProgress(): Progress {
  return progress
}

export function subscribeProgress(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function setProgress(id: string, value: number | null) {
  if (value === null) {
    if (!(id in progress)) return
    const next = { ...progress }
    delete next[id]
    progress = next
  } else {
    const rounded = Math.round(value)
    if (progress[id] === rounded) return
    progress = { ...progress, [id]: rounded }
  }
  for (const listener of listeners) listener()
}
