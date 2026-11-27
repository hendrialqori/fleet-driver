/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/react" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL: string
  /** Opsional (dev/tunnel): origin backend yang URL fotonya dijadikan relatif. */
  readonly VITE_MEDIA_ORIGIN?: string
  /** Opsional (dev lewat ngrok gratis): "true" → kirim `ngrok-skip-browser-warning`. */
  readonly VITE_NGROK_SKIP_WARNING?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

declare const __APP_VERSION__: string
