import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"
import { VitePWA } from "vite-plugin-pwa"

const pkg = JSON.parse(
  readFileSync(resolve(import.meta.dirname, "package.json"), "utf8")
) as { version: string }

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // SPEC C.8: driver yang memutuskan kapan memuat versi baru.
      registerType: "prompt",
      injectRegister: false,
      // Manifest diambil dengan cookie (crossorigin="use-credentials"). Tanpa
      // ini, tunnel seperti ngrok membalas manifest dengan halaman peringatan
      // HTML → manifest tidak valid → Chrome tidak memunculkan dialog pasang.
      useCredentials: true,
      includeAssets: ["icons/favicon-64x64.png", "logo-pb1.png"],
      manifest: {
        id: "/",
        name: "Fleet Driver – PB1",
        short_name: "Fleet Driver",
        description: "Laporan harian driver CV. Putra Borneo Satu",
        lang: "id",
        start_url: "/",
        scope: "/",
        display: "standalone",
        orientation: "portrait",
        theme_color: "#C1121F",
        background_color: "#F4F4F5",
        icons: [
          {
            src: "/icons/pwa-192x192.png",
            sizes: "192x192",
            type: "image/png",
          },
          {
            src: "/icons/pwa-512x512.png",
            sizes: "512x512",
            type: "image/png",
          },
          {
            src: "/icons/maskable-icon-512x512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
          {
            src: "/icons/apple-touch-icon-180x180.png",
            sizes: "180x180",
            type: "image/png",
          },
        ],
      },
      workbox: {
        // App shell. Font heading (Noto Serif) & subset non-latin tidak
        // di-precache; diunduh hanya bila dipakai.
        globPatterns: ["**/*.{js,css,html,png,svg,ico,woff2}"],
        globIgnores: [
          "**/noto-serif-*",
          "**/figtree-*cyrillic*",
          "**/figtree-*vietnamese*",
          "**/figtree-*greek*",
        ],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        navigateFallback: "/index.html",
        navigateFallbackDenylist: [/^\/api\//, /^\/storage\//],
        cleanupOutdatedCaches: true,
        // Instal pertama: langsung kontrol halaman agar foto ikut ter-cache.
        // Update tetap menunggu driver menekan "Muat ulang" (skipWaiting off).
        clientsClaim: true,
        // Data API (/api/driver/*) TIDAK di-cache oleh SW: per driver,
        // ditangani shared/lib/offlineCache.ts.
        runtimeCaching: [
          {
            urlPattern: ({ url }) =>
              url.pathname.startsWith("/storage/") &&
              !url.pathname.startsWith("/api/"),
            handler: "CacheFirst",
            options: {
              cacheName: "fleet-photos",
              expiration: { maxEntries: 60, maxAgeSeconds: 7 * 24 * 60 * 60 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
      devOptions: { enabled: false },
    }),
  ],
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  resolve: {
    alias: {
      "@": resolve(import.meta.dirname, "./src"),
    },
  },
  // Dev/preview lewat tunnel (ngrok): frontend memanggil API secara relatif
  // (VITE_API_BASE_URL=/api/driver) lalu diteruskan ke backend lokal, sehingga
  // cukup satu tunnel dan tidak ada mixed content https→http.
  server: {
    allowedHosts: [".ngrok-free.dev", ".ngrok-free.app", ".ngrok.app"],
    proxy: {
      "/api": { target: "http://localhost:8000", changeOrigin: true },
      "/storage": { target: "http://localhost:8000", changeOrigin: true },
    },
  },
  preview: {
    allowedHosts: [".ngrok-free.dev", ".ngrok-free.app", ".ngrok.app"],
    proxy: {
      "/api": { target: "http://localhost:8000", changeOrigin: true },
      "/storage": { target: "http://localhost:8000", changeOrigin: true },
    },
  },
})
