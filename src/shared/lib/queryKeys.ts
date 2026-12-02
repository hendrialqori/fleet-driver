// Query key TanStack Query (CLAUDE.md). Di shared agar fitur yang saling
// membutuhkan cache yang sama (report, vehicle, upload-queue) tidak saling impor.

export const queryKeys = {
  me: ["me"] as const,
  vehicles: (driverId: number) => ["vehicles", driverId] as const,
  todayLog: (driverId: number) => ["today-log", driverId] as const,
  /** Semua daftar pengajuan service milik/terlihat oleh driver ini. */
  serviceRequestLists: (driverId: number) =>
    ["service-requests", driverId] as const,
  serviceRequests: (driverId: number, scope: "mine" | "approval") =>
    ["service-requests", driverId, scope] as const,
  serviceRequest: (driverId: number, id: number) =>
    ["service-request", driverId, id] as const,
  serviceTypes: ["service-types"] as const,
}
