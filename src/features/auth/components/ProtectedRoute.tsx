import { Navigate, Outlet } from "react-router"

import { useAuth } from "../hooks/useAuth"

/** Hanya untuk driver yang login (token ada & belum kedaluwarsa). */
export function ProtectedRoute() {
  const auth = useAuth()
  if (!auth) return <Navigate to="/login" replace />
  return <Outlet />
}
