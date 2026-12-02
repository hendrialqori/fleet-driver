export type NotificationKind =
  | "service_approved"
  | "service_new"
  | "upload_pending"
  | "odometer_missing"
  | "report_complete"
  | "app_update"

export interface AppNotification {
  id: string
  kind: NotificationKind
  title: string
  body: string
  /** Epoch ms. */
  createdAt: number
  read: boolean
  /** Halaman yang dibuka saat notifikasi diketuk. */
  to?: string
}

export interface NotificationGroup {
  label: string
  items: AppNotification[]
}
