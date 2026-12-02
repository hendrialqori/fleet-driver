import { dayKeyDaysAgoWIB } from "@/shared/utils/datetime"

import type { AppNotification } from "../types"

// DUMMY (slicing UI): belum ada sumber notifikasi di backend / app.
// Ganti fungsi ini dengan data asli (endpoint atau turunan data app) nanti;
// komponen dan store tidak perlu diubah.

const MINUTE = 60_000

/** Waktu WIB pada hari N hari lalu, mis. `atWIB(1, "15:02")` = kemarin 15.02. */
const atWIB = (daysAgo: number, time: string) =>
  new Date(`${dayKeyDaysAgoWIB(daysAgo)}T${time}:00+07:00`).getTime()

export function createDummyNotifications(now = Date.now()): AppNotification[] {
  return [
    {
      id: "dummy-1",
      kind: "service_approved",
      title: "Pengajuan service disetujui",
      body: "Pengajuan service KB 8082 CG disetujui oleh Hendra.",
      createdAt: now - 10 * MINUTE,
      read: false,
      to: "/service",
    },
    {
      id: "dummy-2",
      kind: "upload_pending",
      title: "2 foto belum terkirim",
      body: "Odometer akhir dan BBM dari 0 menunggu sinyal.",
      createdAt: now - 38 * MINUTE,
      read: false,
      to: "/",
    },
    {
      id: "dummy-3",
      kind: "odometer_missing",
      title: "Odometer akhir belum diisi",
      body: "Ambil foto odometer akhir sebelum selesai bertugas.",
      createdAt: now - 112 * MINUTE,
      read: false,
      to: "/",
    },
    {
      id: "dummy-4",
      kind: "service_new",
      title: "Pengajuan service baru",
      body: "Budi mengajukan service untuk KB 8104 CF.",
      createdAt: atWIB(1, "15:02"),
      read: true,
      to: "/service?tab=approval",
    },
    {
      id: "dummy-5",
      kind: "report_complete",
      title: "Laporan lengkap",
      body: "4 foto laporan kemarin sudah terkirim.",
      createdAt: atWIB(1, "16:40"),
      read: true,
    },
    {
      id: "dummy-6",
      kind: "app_update",
      title: "Versi baru tersedia",
      body: "Buka ulang aplikasi untuk memakai versi terbaru.",
      createdAt: atWIB(4, "10:00"),
      read: true,
    },
  ]
}
