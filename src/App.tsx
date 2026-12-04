import { QueryClientProvider } from "@tanstack/react-query"
import { createBrowserRouter, Navigate, RouterProvider } from "react-router"

import { PwaUpdater } from "@/components/PwaUpdater"
import { Toaster } from "@/components/ui/sonner"
import { loadAccountPage } from "@/features/account"
import { GuestRoute, loadLoginPage, ProtectedRoute } from "@/features/auth"
import {
  loadNotificationPage,
  setupNotificationEvents,
} from "@/features/notification"
import { ReportPage } from "@/features/report"
import { loadServicePages } from "@/features/service"
import { AuthLayout } from "@/layouts/AuthLayout"
import { MainLayout } from "@/layouts/MainLayout"
import { queryClient } from "@/shared/lib/queryClient"

// Code splitting: Laporan (layar pertama, harus siap tanpa sinyal) ikut chunk
// utama; halaman lain dimuat saat dibuka lewat `lazy` router — halaman lama
// tetap tampil sampai chunk siap (tanpa kedip). Semua chunk tetap di-precache
// service worker, jadi tetap bisa dibuka offline.
const router = createBrowserRouter([
  {
    // Hanya saat app dibuka langsung di halaman lazy, sampai chunk-nya siap
    // (dari precache: hitungan milidetik).
    hydrateFallbackElement: <div className="min-h-svh bg-zinc-100" />,
    children: [
      {
        element: <GuestRoute />,
        children: [
          {
            element: <AuthLayout />,
            children: [
              {
                path: "/login",
                lazy: async () => ({
                  Component: (await loadLoginPage()).LoginPage,
                }),
              },
            ],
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
              {
                path: "/service",
                lazy: async () => ({
                  Component: (await loadServicePages()).ServicePage,
                }),
              },
              {
                path: "/service/baru",
                lazy: async () => ({
                  Component: (await loadServicePages()).ServiceCreatePage,
                }),
              },
              {
                path: "/service/:id",
                lazy: async () => ({
                  Component: (await loadServicePages()).ServiceDetailPage,
                }),
              },
              {
                path: "/service/:id/ubah",
                lazy: async () => ({
                  Component: (await loadServicePages()).ServiceEditPage,
                }),
              },
              {
                path: "/approval",
                lazy: async () => ({
                  Component: (await loadServicePages()).ApprovalPage,
                }),
              },
              {
                path: "/akun",
                lazy: async () => ({
                  Component: (await loadAccountPage()).AccountPage,
                }),
              },
              {
                path: "/notifikasi",
                lazy: async () => ({
                  Component: (await loadNotificationPage()).NotificationPage,
                }),
              },
            ],
          },
        ],
      },
      { path: "*", element: <Navigate to="/" replace /> },
    ],
  },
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
