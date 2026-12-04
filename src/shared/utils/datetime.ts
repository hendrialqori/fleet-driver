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

const shortDateFormat = new Intl.DateTimeFormat("id-ID", {
  timeZone: TIME_ZONE,
  weekday: "long",
  day: "numeric",
  month: "short",
  year: "numeric",
})

const dayMonthFormat = new Intl.DateTimeFormat("id-ID", {
  timeZone: TIME_ZONE,
  day: "numeric",
  month: "short",
})

// Intl id-ID memberi "Agu"/"Agt" tergantung engine dan kadang titik ("Des.").
const tidyMonth = (s: string) => s.replace(/\./g, "")

/** "Senin, 1 Des 2026" */
export function formatShortDate(value: DateInput): string {
  return tidyMonth(shortDateFormat.format(toDate(value)))
}

/** "24 Nov" */
export function formatDayMonth(value: DateInput): string {
  return tidyMonth(dayMonthFormat.format(toDate(value)))
}

const dayMonthYearFormat = new Intl.DateTimeFormat("id-ID", {
  timeZone: TIME_ZONE,
  day: "numeric",
  month: "short",
  year: "numeric",
})

/** "24 Nov 2026" */
export function formatDayMonthYear(value: DateInput): string {
  return tidyMonth(dayMonthYearFormat.format(toDate(value)))
}

const monthYearFormat = new Intl.DateTimeFormat("id-ID", {
  timeZone: TIME_ZONE,
  month: "long",
  year: "numeric",
})

/** "November 2026" */
export function formatMonthYear(value: DateInput): string {
  return monthYearFormat.format(toDate(value))
}

/** `'YYYY-MM'` di WIB (kunci pengelompokan per bulan). */
export function monthKeyWIB(value: DateInput): string {
  return dayKeyWIB(value).slice(0, 7)
}

/** Tanggal `YYYY-MM-DD` sebagai waktu (tengah hari WIB) untuk formatter. */
export function dayKeyToDate(dayKey: string): Date {
  return new Date(`${dayKey}T12:00:00${OFFSET_LABEL}`)
}

/** `HH:MM` di WIB (nilai `<input type="time">`). */
export function timeInputWIB(value: DateInput): string {
  const p = wibParts(toDate(value))
  return `${pad(p.hour)}:${pad(p.minute)}`
}

const weekdayShortFormat = new Intl.DateTimeFormat("id-ID", {
  timeZone: TIME_ZONE,
  weekday: "short",
})

/** "Sen" */
export function formatWeekdayShort(value: DateInput): string {
  return tidyMonth(weekdayShortFormat.format(toDate(value)))
}

/** `YYYY-MM-DD` WIB untuk N hari sebelum hari ini (1 = kemarin). */
export function dayKeyDaysAgoWIB(days: number): string {
  return dayKeyWIB(Date.now() - days * 86_400_000)
}

/** Tanggal untuk `dayKey` (`'YYYY-MM-DD'`), mis. "25 November 2026". */
export function formatDayKey(dayKey: string): string {
  return formatDate(`${dayKey}T12:00:00${OFFSET_LABEL}`)
}

/** "Baru saja", "5 menit lalu", "3 jam lalu", "2 hari lalu", lalu "24 Nov". */
export function formatRelativeTime(value: DateInput, now = Date.now()): string {
  const minutes = Math.floor(
    Math.max(0, now - toDate(value).getTime()) / 60_000
  )
  if (minutes < 1) return "Baru saja"
  if (minutes < 60) return `${minutes} menit lalu`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} jam lalu`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days} hari lalu`
  return formatDayMonth(value)
}
