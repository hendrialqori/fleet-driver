export { NotificationSettingsCard } from "./components/NotificationSettingsCard"
export { usePushResync } from "./hooks/usePushResync"
export { useUnreadNotificationCount } from "./hooks/useUnreadNotificationCount"
export { setupNotificationEvents } from "./services/notificationEvents"
export { disablePushBeforeLogout } from "./services/pushSubscription"

/** Halaman Notifikasi dimuat terpisah (code splitting). */
export const loadNotificationPage = () =>
  import("./components/NotificationPage")
