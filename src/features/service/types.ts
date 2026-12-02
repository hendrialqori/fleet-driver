export type ServiceListScope = "mine" | "approval"

/** Aksi yang boleh dilakukan driver ini pada satu pengajuan (dihitung di PWA). */
export interface ServiceAbilities {
  update: boolean
  delete: boolean
  approve: boolean
  complete: boolean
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
