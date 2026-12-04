/**
 * Daftar pengajuan: `mine` (menu Service), `approval` (Approval › Perlu
 * approve) dan `approval-history` (Approval › Riwayat).
 */
export type ServiceListScope = "mine" | "approval" | "approval-history"

/** Aksi yang boleh dilakukan driver ini pada satu pengajuan (dihitung di PWA). */
export interface ServiceAbilities {
  /** Pengajuan milik driver yang login. */
  owner: boolean
  update: boolean
  delete: boolean
  approve: boolean
  reject: boolean
  /** Tambah/hapus foto dokumentasi (pemilik, `pending`). */
  editDocumentation: boolean
  /** Kartu "Bukti service" + tambah/hapus (pemilik, `approved`). */
  editProof: boolean
  /** Tombol "Isi jam pulang & selesaikan" tampil. */
  complete: boolean
  /** …dan aktif: sudah ada ≥ 1 foto bukti service di server. */
  completeReady: boolean
  /** "Unduh PDF": pengajuan `completed`, pemilik atau punya izin approve. */
  downloadPdf: boolean
}

/** Isi form "Ajukan service" (nilai input mentah). */
export interface ServiceFormValues {
  plate: string | null
  serviceDate: string // YYYY-MM-DD
  departureTime: string // "" | HH:MM
  workshopName: string
  complaint: string
  serviceTypes: string[] // value
}

/** Pesan 422 per field form (pesan pertama). */
export type FieldErrors = Partial<Record<string, string>>

/** Foto dokumentasi yang dipilih di form Ajukan (sudah diperkecil di HP). */
export interface PickedPhoto {
  id: string
  file: File
}
