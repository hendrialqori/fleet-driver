// Tanggal & waktu (SPEC C.9). "Hari ini" mengikuti server: Asia/Pontianak (UTC+7,
// tanpa DST). Jam HP hanya perkiraan; keputusan akhir tetap dari server (422).

export const TIME_ZONE = "Asia/Pontianak"
const OFFSET_MINUTES = 7 * 60
const OFFSET_LABEL = "+07:00"

export type DateInput = Date | string | number

function toDate(value: DateInput): Date {
  return value instanceof Date ? value : new Date(value)
}

const pad = (n: number, width = 2) => String(n).padStart(width, "0")

/** Komponen tanggal/jam "dinding" di WIB, tidak bergantung zona HP. */
function wibParts(date: Date) {
  const shifted = new Date(date.getTime() + OFFSET_MINUTES * 60_000)
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
    hour: shifted.getUTCHours(),
    minute: shifted.getUTCMinutes(),
    second: shifted.getUTCSeconds(),
  }
}

/** `'YYYY-MM-DD'` di WIB untuk waktu tertentu. */
export function dayKeyWIB(value: DateInput): string {
  const p = wibParts(toDate(value))
  return `${pad(p.year, 4)}-${pad(p.month)}-${pad(p.day)}`
}

/** `'YYYY-MM-DD'` hari ini di WIB. */
export function todayKeyWIB(): string {
  return dayKeyWIB(new Date())
}

export function isTodayWIB(value: DateInput): boolean {
  return dayKeyWIB(value) === todayKeyWIB()
}

/** ISO 8601 dengan offset `+07:00`, mis. `2026-11-26T08:15:30+07:00`. Pakai ini, bukan `toISOString()`. */
export function toIsoWIB(value: DateInput): string {
  const p = wibParts(toDate(value))
  return (
    `${pad(p.year, 4)}-${pad(p.month)}-${pad(p.day)}` +
    `T${pad(p.hour)}:${pad(p.minute)}:${pad(p.second)}${OFFSET_LABEL}`
  )
}

export function nowIsoWIB(): string {
  return toIsoWIB(new Date())
}

// ---------------------------------------------------------------------------
// Tampilan (id-ID)

const longDateFormat = new Intl.DateTimeFormat("id-ID", {
  timeZone: TIME_ZONE,
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
})

const dateFormat = new Intl.DateTimeFormat("id-ID", {
  timeZone: TIME_ZONE,
  day: "numeric",
  month: "long",
  year: "numeric",
})

const timeFormat = new Intl.DateTimeFormat("id-ID", {
  timeZone: TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
})

/** "Kamis, 26 November 2026" */
export function formatLongDate(value: DateInput): string {
  return longDateFormat.format(toDate(value))
}

/** "26 November 2026" */
export function formatDate(value: DateInput): string {
  return dateFormat.format(toDate(value))
}

/** "13.28" */
export function formatTime(value: DateInput): string {
  // Beberapa engine memakai ":" untuk id-ID; desain memakai titik.
  return timeFormat.format(toDate(value)).replace(":", ".")
}

/** Tanggal untuk `dayKey` (`'YYYY-MM-DD'`), mis. "25 November 2026". */
export function formatDayKey(dayKey: string): string {
  return formatDate(`${dayKey}T12:00:00${OFFSET_LABEL}`)
}
