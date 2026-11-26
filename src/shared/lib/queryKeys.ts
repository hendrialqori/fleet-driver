// Query key TanStack Query (CLAUDE.md). Di shared agar fitur yang saling
// membutuhkan cache yang sama (report, vehicle, upload-queue) tidak saling impor.

export const queryKeys = {
  me: ["me"] as const,
  vehicles: (driverId: number) => ["vehicles", driverId] as const,
  todayLog: (driverId: number) => ["today-log", driverId] as const,
}
