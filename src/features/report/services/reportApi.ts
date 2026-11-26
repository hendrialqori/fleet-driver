// Endpoint activity-logs untuk fitur laporan. GET ada di shared karena antrean
// upload juga membutuhkannya; POST lewat antrean (features/upload-queue).
export { fetchTodayLog } from "@/shared/lib/todayLogApi"
