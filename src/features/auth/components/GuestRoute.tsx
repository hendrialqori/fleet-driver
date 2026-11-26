import { Navigate, Outlet } from "react-router"

import { useAuth } from "../hooks/useAuth"

/** Hanya bila belum login; driver yang sudah login diarahkan ke Laporan. */
export function GuestRoute() {
  const auth = useAuth()
  if (auth) return <Navigate to="/" replace />
  return <Outlet />
}
