# Progress — Fleet-Driver PWA

Diperbarui oleh Claude Code setiap selesai fase (`/setup`, `/fase <n>`, `/lanjut`).

| Fase | Status | Catatan |
|---|---|---|
| 0 — Setup | ☑ | Scaffold preset `b5AxXB7xfE` (base-nova, Base UI, font Figtree), dependensi + komponen shadcn, `--primary` merah, `.env`, `vite-env.d.ts`, `__APP_VERSION__` |
| 1 — Fondasi `shared/` | ☑ | `shared/types/api.ts`, `shared/lib/{api,queryClient,networkStatus}.ts`, `shared/utils/{datetime,compressImage}.ts`, `shared/hooks/useOnlineStatus.ts`. Diuji otomatis: datetime di Node (beberapa TZ, batas tengah malam WIB), compressImage di Chrome headless |
| 2 — Auth + routing + layout | ☐ | |
| 3 — Kendaraan + laporan (tampilan) | ☐ | |
| 4 — Ambil foto + draf + Simpan | ☐ | |
| 5 — Antrean upload | ☐ | |
| 6 — Cache offline + PWA | ☐ | |
| 7 — Akun + rapikan | ☐ | |

## Keputusan kecil selama pengerjaan

- Fase 0: preset memasang font **Figtree** (bukan Inter) dan komponen berbasis **Base UI** (`@base-ui/react`), bukan Radix. Font preset dipertahankan (menambah Inter = dependensi baru).
- Fase 0: hanya `--primary`/`--primary-foreground` yang diubah. Latar halaman `#F4F4F5` dipasang lewat kelas `bg-zinc-100` di layout (zinc-100 = `#F4F4F5`), bukan mengubah token preset.
- Fase 0: `ThemeProvider` bawaan template dihapus — aplikasi hanya tema terang.
- Fase 0: versi aplikasi untuk footer Akun di-inject sebagai `__APP_VERSION__` (Vite `define` dari `package.json`).
- Fase 0: `fleet-driver-handoff.zip` di-`.gitignore` (arsip duplikat isi paket).
- Fase 1: `shared/lib/api.ts` tidak bisa impor `features/auth`; token & handler 401 didaftarkan via `configureApiAuth({ getToken, onUnauthorized })`.
- Fase 1: `shared/lib/networkStatus.ts` (tambahan) — error `network` dari axios menandai offline sementara sampai ada respons/event `online` (SPEC C.6).
- Fase 1: `compressImage` menerima opsi `name` (nama file hasil `{field}.jpg`); fallback decode via `<img>` bila `createImageBitmap` gagal.

## Belum beres / perlu dicek user

- `npm audit`: 4 peringatan *moderate* dari `workbox-build` (dependensi `vite-plugin-pwa`, hanya saat build). Perbaikan otomatis menurunkan versi plugin → tidak dijalankan.
