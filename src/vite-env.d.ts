/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/react" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL: string
  /**
   * Opsional: origin backend (mis. https://api.domain.com) yang URL fotonya
   * dijadikan relatif agar lewat proxy Nginx / Vite (satu origin).
   */
  readonly VITE_MEDIA_ORIGIN?: string
  /** "true" = tes di HP lewat ngrok (lihat vite.config.ts & api.ts). Production: false. */
  readonly VITE_USE_NGROK?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

declare const __APP_VERSION__: string
