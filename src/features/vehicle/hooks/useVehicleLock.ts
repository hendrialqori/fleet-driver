/**
 * Kendaraan terkunci untuk hari ini (SPEC C.3) bila log hari ini sudah ada
 * di server, atau antrean upload hari ini sudah berisi item (Simpan pertama
 * sudah ditekan tapi belum sampai ke server).
 *
 * Status log dan antrean diberikan pemanggil (halaman Laporan) supaya fitur
 * vehicle tidak bergantung balik ke report/upload-queue.
 */
export function useVehicleLock({
  hasLog,
  queuedToday,
}: {
  hasLog: boolean
  queuedToday: number
}): { locked: boolean } {
  return { locked: hasLog || queuedToday > 0 }
}
