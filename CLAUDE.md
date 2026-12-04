# CLAUDE.md — Fleet-Driver PWA

> Bila user berkata "baca HANDOFF" / "lanjutkan": ikuti `HANDOFF.md` — kerjakan semua fase berurutan secara mandiri dan lanjutkan dari fase pertama yang belum dicentang di `docs/PROGRESS.md`.

PWA untuk driver CV. Putra Borneo Satu: login, pilih kendaraan, lalu unggah 4 foto laporan harian (odometer awal/akhir, BBM dari 0, nota BBM). Harus tetap bisa dipakai tanpa sinyal.

- **Spesifikasi lengkap (sumber kebenaran):** `docs/SPEC.md` — baca bagian yang relevan sebelum mengerjakan fitur.
- **Instruksi kerja, urutan fase & checklist:** `HANDOFF.md` (root)
- **Flow upload:** `docs/upload-flow.excalidraw`
- **Desain:** screenshot tiap layar di `docs/design/*.png` (390×844 @2x) — **lihat gambarnya sebelum membuat UI**; sumber aslinya canvas "Fleet-Driver App" (link di `HANDOFF.md`)
- **Progres:** `docs/PROGRESS.md` — perbarui setiap selesai fase.
- **Deploy:** `docs/DEPLOY.md` + `deploy/` (Nginx proxy `/api` & `/storage` ke Laravel, `deploy/deploy.sh`). Ubah perilaku cache/proxy → perbarui `deploy/nginx/*.conf` juga.

## Perintah

```bash
npm run dev          # dev server
npm run build        # tsc -b && vite build
npm run lint
npx tsc -b --noEmit  # cek tipe
npm run preview      # tes PWA/service worker (SW tidak aktif di dev)
npx shadcn@latest add <komponen>
```

Setelah mengubah kode: jalankan cek tipe dan lint sebelum menyatakan selesai.

Slash command project (`.claude/commands/`):

| Command | Fungsi |
|---|---|
| `/setup` | Fase 0: dependensi, komponen shadcn, tema, env |
| `/fase <n>` | Kerjakan satu fase dari `HANDOFF.md` |
| `/lanjut` | Kerjakan fase berikutnya yang belum selesai |
| `/cek` | tsc + lint + build, perbaiki error |
| `/review [path]` | Review terhadap aturan domain (tanpa mengubah kode) |
| `/tes-manual <fitur>` | Panduan tes manual di HP |

## Stack

Vite + React + TypeScript (strict) · shadcn/ui (preset `b5AxXB7xfE`) + Tailwind · `react-router` · `axios` · `@tanstack/react-query` · `idb-keyval` · `vite-plugin-pwa` · `react-webcam` (kamera di dalam app).
React Compiler (`babel-plugin-react-compiler` lewat `@rolldown/plugin-babel`, `vite.config.ts`): memoisasi otomatis — jangan tambah `useMemo`/`useCallback` manual; `memo` hanya untuk item di dalam `.map()` (compiler tidak memoisasi per item).
Jangan menambah dependensi lain (termasuk state manager) tanpa bertanya dulu.

## Struktur

```
src/
├── features/<fitur>/{components,hooks,services}/ + types.ts + index.ts
│   fitur: auth, report, vehicle, upload-queue, account, service, notification
├── shared/{lib,hooks,utils,types}/   # lintas-fitur (api.ts, queryClient.ts, datetime.ts, compressImage.ts, types/api.ts)
├── layouts/                          # MainLayout (header merah Laporan + BottomNav 4 tab, +Approval untuk supervisor), AuthLayout
├── components/PageHeader.tsx         # header merah Akun/Service/Approval/Notifikasi (+ tombol kembali / aksi kanan)
├── components/CameraCapture.tsx      # kamera di dalam app (Laporan & foto Service)
├── components/ui/                    # komponen shadcn (hasil generate)
├── App.tsx                           # router + providers
└── main.tsx
```

- Antar fitur **hanya** impor dari `@/features/<x>` (index.ts). `shared/` tidak boleh mengimpor dari `features/`.
- Satu komponen per file, nama file = nama komponen (PascalCase). Hook `useXxx.ts`.
- Alias impor `@/` → `src/`.

## Konvensi kode

- TypeScript strict, **tanpa `any`** (pakai `unknown` + penyempitan). Tipe API ada di `shared/types/api.ts` — jangan diduplikasi.
- Semua HTTP lewat instance axios di `shared/lib/api.ts`; jangan `fetch` langsung. Error selalu `ApiError` dengan `kind`: `network | unauthorized | validation | too_large | server`.
- `FormData`: **jangan set `Content-Type` manual**. Jangan kirim cookie (`withCredentials: false`).
- Server state lewat TanStack Query (query key di `shared/lib/queryKeys.ts`: `['me']`, `['vehicles', driverId]`, `['today-log', driverId]`, `['service-requests', driverId, scope]` (scope `mine | approval | approval-history`), `['service-request', driverId, id]`, `['service-types']`, `['notifications', driverId]`, `['notifications-unread', driverId]`, `['push-public-key']`). Setelah POST sukses pakai `setQueryData` dari respons, bukan refetch.
- State antrean/draf: store idb-keyval + `useSyncExternalStore`, bukan Context besar atau library.
- Semua teks UI **Bahasa Indonesia**. Pesan 422 dari server ditampilkan apa adanya.
- Waktu/tanggal: selalu lewat `shared/utils/datetime.ts` (zona **Asia/Pontianak**, ISO dengan offset `+07:00`). Jangan `toISOString()` untuk nilai yang dikirim ke API.
- Styling: Tailwind + token shadcn. Warna brand `--primary` = `#C1121F` (`oklch(0.516 0.202 25.9)`). Target sentuh ≥ 44px. Pakai elemen asli (`<button>`, `<a>`, `<label>`), `aria-label` untuk tombol ikon.
- Ikon: `lucide-react` (bawaan shadcn).

## Aturan domain (jangan dilanggar)

1. Endpoint hanya yang ada di SPEC bagian B: laporan (`POST /login`, `GET /me`, `GET /vehicles`, `GET|POST /activity-logs/today`) Service (`/service-types`, `/service-requests…`, SPEC B.10), dan Notifikasi/Web Push (`/notifications…`, `/push-subscriptions…`, SPEC B.11). Backend tidak boleh diubah.
2. Foto yang diambil → **draf** (IndexedDB). Baru masuk **antrean upload** setelah driver menekan **Simpan Perubahan**. Tombol aktif hanya bila ada draf.
3. Semua upload lewat antrean (online maupun offline), satu request per foto, berurutan. Satu item per field — foto baru menggantikan yang lama.
4. `plate_number` hanya dikirim pada upload pertama hari itu (log `null`). Setelah log ada **atau** antrean hari ini berisi item → kendaraan **terkunci**, tidak ada tombol Ganti.
5. `fuel_receipt` selalu dikirim bersama `fuel_receipt_uploaded_at` = waktu foto diambil (bukan waktu upload).
6. Item/draf dengan tanggal WIB ≠ hari ini **tidak dikirim** (tandai kedaluwarsa) — kalau dikirim akan masuk ke log hari berikutnya.
7. 401 → hapus token & cache, ke `/login`, **antrean tetap disimpan**. Network/5xx → retry backoff. 422 → gagal + pesan. 413 → kompres ulang lebih kecil, coba sekali lagi.
8. Kelengkapan: odometer awal & akhir wajib; foto BBM opsional tapi harus berpasangan. Progres "N dari 4 foto" terisi dari kiri, menghitung foto server + antrean (draf tidak).
9. Hanya Nota BBM yang menampilkan jam ("Terkirim · HH.mm" dari `fuel_receipt_uploaded_at`).
10. Service (SPEC C.11): hak akses dari `driver.permissions` (login / `GET /me`) + status + pemilik + `driver.position`, dihitung **hanya** di `serviceAbilities()` (`features/service/utils.ts`) — jangan cek permission/status langsung di komponen. Jenis service diambil dari `GET /service-types`, jangan ditulis manual (jenis lama yang tidak ada di sana tidak dikirim ulang). Approve, Hapus, dan Selesaikan wajib dikonfirmasi; Tolak wajib alasan. Pengajuan supervisor driver hanya diputuskan admin. Foto pengajuan: maks 4 per jenis, diperkecil di HP, satu foto per request lewat `useServicePhotos` (bukan antrean Laporan); foto dokumentasi saat mengajukan ikut dalam `POST /service-requests`.

## Gotcha

- `.click()` pada `<input type="file">` harus langsung di handler klik (jangan setelah `await`).
- `createObjectURL` → selalu `revokeObjectURL` saat pratinjau diganti/unmount.
- Service worker **tidak** boleh cache `/api/driver/*` (data per driver); cache data API ditangani `shared/lib/offlineCache.ts`.
- `src/sw.ts` (Background Sync antrean) mengimpor `features/upload-queue/background.ts` → `services/queueSend.ts` → `shared/lib/*`. Modul di jalur itu **tidak boleh** memakai `window`, `document`, `localStorage`, React, atau queryClient (dicek `tsconfig.sw.json`, lib WebWorker).
- Push: `src/sw.ts` menangani `push`/`notificationclick`; kontrak pesan SW ↔ halaman di `shared/lib/pushMessages.ts`. `Notification.requestPermission()` harus dipanggil langsung dari klik. Logout manual menghapus langganan di server **sebelum** token dihapus.
- Rate limit login dikembalikan sebagai **422**, bukan 429.
- `GET /vehicles` mengembalikan array langsung, bukan `{ data }`.
- Jangan logout karena error jaringan saat start (offline harus tetap bisa masuk dengan cache).
- React Compiler belum mendukung `try { } finally { }` / `try` tanpa `catch` di komponen & hook: seluruh komponen dilewati (tanpa memoisasi). Pakai `promise.then(...).finally(...)`. Build menampilkan `[react-compiler] dilewati: …` bila ada yang terlewat — harus 0.
- Code splitting: halaman lazy dimuat lewat loader `load*` di `index.ts` fitur. Jangan re-export komponen halaman secara statis dari `index.ts` (ikut chunk utama). Progres upload: `useUploadProgress(id)`, jangan dimasukkan ke `useUploadQueue` (memicu render seluruh halaman tiap 1%).
