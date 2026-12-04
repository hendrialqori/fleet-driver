import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import babel from "@rolldown/plugin-babel"
import tailwindcss from "@tailwindcss/vite"
import react, { reactCompilerPreset } from "@vitejs/plugin-react"
import type { LoggerEvent } from "babel-plugin-react-compiler"
import { defineConfig, loadEnv } from "vite"
import { VitePWA } from "vite-plugin-pwa"

const pkg = JSON.parse(
  readFileSync(resolve(import.meta.dirname, "package.json"), "utf8")
) as { version: string }

// Host tunnel ngrok yang diizinkan saat VITE_USE_NGROK=true. Tanpa ini Vite
// menolak host asing dengan 403 "Blocked request".
const NGROK_HOSTS = [
  ".ngrok-free.app",
  ".ngrok-free.dev",
  ".ngrok.app",
  ".ngrok.io",
]

// Dev/preview lokal: frontend memanggil API secara relatif
// (VITE_API_BASE_URL=/api/driver) lalu diteruskan ke backend lokal — sama
// seperti proxy Nginx di production (deploy/nginx/fleet-driver.conf).
const LOCAL_PROXY = {
  "/api": { target: "http://localhost:8000", changeOrigin: true },
  "/storage": { target: "http://localhost:8000", changeOrigin: true },
}

/** Peringatan build bila React Compiler melewati sebuah komponen/hook. */
function warnReactCompilerSkip(filename: string | null, event: LoggerEvent) {
  if (event.kind !== "CompileError" && event.kind !== "PipelineError") return
  const file = (filename?.split(/[\\/]src[\\/]/)[1] ?? filename)?.replace(
    /\\/g,
    "/"
  )
  const line = event.fnLoc?.start.line ?? "?"
  const reason =
    event.kind === "CompileError" ? event.detail.reason : event.data
  console.warn(`[react-compiler] dilewati: src/${file}:${line} — ${reason}`)
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // VITE_USE_NGROK=true: tes di HP lewat ngrok (izinkan host ngrok, manifest
  // dengan cookie, header lewati-peringatan di api.ts). false/kosong: normal.
  const useNgrok =
    loadEnv(mode, import.meta.dirname, "").VITE_USE_NGROK === "true"
  const allowedHosts = useNgrok ? NGROK_HOSTS : undefined
  // Di Windows "localhost" → ::1 (IPv6) saja, sedangkan ngrok menyambung ke
  // 127.0.0.1 → ERR_NGROK_8012. Dengarkan IPv4 secara eksplisit.
  const host = useNgrok ? "127.0.0.1" : undefined

  return {
    plugins: [
      react(),
      // React Compiler: memoisasi komponen/hook otomatis saat build, jadi
      // `useMemo`/`useCallback` manual umumnya tidak diperlukan. Komponen
      // yang tidak bisa di-compile DILEWATI diam-diam (tetap jalan, tanpa
      // memoisasi) — mis. melanggar Rules of React (dijaga ESLint) atau
      // memakai sintaks yang belum didukung seperti `try { } finally { }`.
      // Logger di bawah menampilkan peringatan agar tidak terlewat.
      babel({
        presets: [
          reactCompilerPreset({
            logger: { logEvent: warnReactCompilerSkip },
          }),
        ],
      }),
      tailwindcss(),
      VitePWA({
        // SPEC C.8: driver yang memutuskan kapan memuat versi baru.
        registerType: "prompt",
        injectRegister: false,
        // ngrok gratis membalas request tanpa cookie-nya dengan halaman
        // peringatan HTML → manifest tidak valid → tombol pasang tidak muncul.
        useCredentials: useNgrok,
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
        // Service worker sendiri (src/sw.ts): precache + cache foto +
        // Background Sync untuk antrean upload saat app ditutup.
        strategies: "injectManifest",
        srcDir: "src",
        filename: "sw.ts",
        injectManifest: {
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
        },
        devOptions: { enabled: false },
      }),
    ],
    build: {
      rolldownOptions: {
        output: {
          // Library dipisah dari kode app: saat versi baru dirilis, HP driver
          // hanya mengunduh ulang chunk app (vendor tetap di precache SW).
          // Library yang hanya dipakai halaman lazy (mis. react-webcam) tidak
          // dimasukkan agar tetap ikut chunk halamannya.
          codeSplitting: {
            groups: [
              {
                name: "react",
                test: /[\\/]node_modules[\\/](react|react-dom|scheduler|react-router)[\\/]/,
              },
              {
                name: "vendor",
                test: /[\\/]node_modules[\\/](@base-ui|@tanstack|axios|sonner|cn|idb-keyval|lucide-react|use-sync-external-store|class-variance-authority|tabbable|@floating-ui)[\\/]/,
              },
            ],
          },
        },
      },
    },
    define: {
      __APP_VERSION__: JSON.stringify(pkg.version),
    },
    resolve: {
      alias: {
        "@": resolve(import.meta.dirname, "./src"),
      },
    },
    server: { host, allowedHosts, proxy: LOCAL_PROXY },
    preview: { host, allowedHosts, proxy: LOCAL_PROXY },
  }
})
