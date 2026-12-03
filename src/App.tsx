import { QueryClientProvider } from "@tanstack/react-query"
import { createBrowserRouter, Navigate, RouterProvider } from "react-router"

import { PwaUpdater } from "@/components/PwaUpdater"
import { Toaster } from "@/components/ui/sonner"
import { AccountPage } from "@/features/account"
import { GuestRoute, LoginPage, ProtectedRoute } from "@/features/auth"
import {
  NotificationPage,
  setupNotificationEvents,
} from "@/features/notification"
import { ReportPage } from "@/features/report"
import {
  ServiceCreatePage,
  ServiceDetailPage,
  ServiceEditPage,
  ServicePage,
} from "@/features/service"
import { AuthLayout } from "@/layouts/AuthLayout"
import { MainLayout } from "@/layouts/MainLayout"
import { queryClient } from "@/shared/lib/queryClient"

const router = createBrowserRouter([
  {
    element: <GuestRoute />,
    children: [
      {
        element: <AuthLayout />,
        children: [{ path: "/login", element: <LoginPage /> }],
      },
    ],
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <MainLayout />,
        children: [
          { path: "/", element: <ReportPage /> },
          { path: "/service", element: <ServicePage /> },
          { path: "/service/baru", element: <ServiceCreatePage /> },
          { path: "/service/:id", element: <ServiceDetailPage /> },
          { path: "/service/:id/ubah", element: <ServiceEditPage /> },
          { path: "/akun", element: <AccountPage /> },
          { path: "/notifikasi", element: <NotificationPage /> },
        ],
      },
    ],
  },
  { path: "*", element: <Navigate to="/" replace /> },
])

// Notifikasi push diketuk saat app sudah terbuka: SW memfokuskan tab ini lalu
// meminta pindah halaman lewat router (tanpa memuat ulang).
setupNotificationEvents((path) => void router.navigate(path))

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <Toaster theme="light" position="top-center" />
      <PwaUpdater />
    </QueryClientProvider>
  )
}

export default App
