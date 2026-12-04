# Progress — Fleet-Driver PWA

Diperbarui oleh Claude Code setiap selesai fase (`/setup`, `/fase <n>`, `/lanjut`).

| Fase | Status | Catatan |
|---|---|---|
| 0 — Setup | ☑ | Scaffold preset `b5AxXB7xfE` (base-nova, Base UI, font Figtree), dependensi + komponen shadcn, `--primary` merah, `.env`, `vite-env.d.ts`, `__APP_VERSION__` |
| 1 — Fondasi `shared/` | ☑ | `shared/types/api.ts`, `shared/lib/{api,queryClient,networkStatus}.ts`, `shared/utils/{datetime,compressImage}.ts`, `shared/hooks/useOnlineStatus.ts`. Diuji otomatis: datetime di Node (beberapa TZ, batas tengah malam WIB), compressImage di Chrome headless |
| 2 — Auth + routing + layout | ☑ | features/auth (tokenStorage, authApi, session, useAuth/useLogin/useSession, LoginForm, Protected/GuestRoute, DriverAvatar), layouts/{Auth,Main}Layout + AppHeader + BottomNav, features/service, App.tsx router. E2E (mock API + Chrome headless) 22/22 lolos |
| 3 — Kendaraan + laporan (tampilan) | ☑ | features/vehicle (vehicleApi, useVehicles, useSelectedVehicle, useVehicleLock, VehicleCard, VehicleThumb, VehiclePickerDrawer/Body), features/report (reportApi, useTodayLog, useSlotStates, constants, utils, PhotoGrid, PhotoSlot(+Preview/Status), ReportStatus, EmptyVehicleCard, ReportSkeleton, ReportPage). E2E 22/22 lolos |
| 4 — Ambil foto + draf + Simpan | ☑ | shared/lib/idb.ts, shared/hooks/useObjectUrls.ts, report: draftStore, useDrafts, usePhotoPicker, usePhotoCapture, useDraftMaintenance, PhotoSourceDrawer(+Option), PhotoViewer, SaveBar; upload-queue/services/uploadApi.ts; titik kuning BottomNav. commitAll sementara POST langsung. E2E 31/31 lolos |
| 5 — Antrean upload | ☑ | upload-queue: types, queueStore (IDB + BroadcastChannel), queueProcessor (locks, backoff, 401/422/413/5xx/network/kedaluwarsa, abort saat offline), queueActions, uploadProgress, useUploadQueue, useQueueRunner, OfflineBanner, UploadQueueDrawer(+ItemRow); commitAll → enqueue; useSlotStates server+antrean+draf. E2E 43/43 (semua skenario Antrean di checklist) + regresi Fase 2–4 lolos |
| 6 — Cache offline + PWA | ☑ | shared/lib/offlineCache.ts (+hydrate di main.tsx), initialData vehicles & today-log, vite-plugin-pwa (manifest, precache, runtime cache foto), components/PwaUpdater.tsx, shared/hooks/useInstallPrompt.ts, auth/LoginPage + InstallAppCard, storage.persist(). E2E di build produksi 23/23: installable, mode pesawat dengan data terakhir, antrean bertahan offline, toast versi baru |
| 7 — Akun + rapikan | ☑ | features/account (AccountPage, AccountMenuItem, InstallAppItem, LogoutConfirmDrawer); polish: staleTime today-log, tombol Ganti, audit a11y/responsif. E2E 28/28 + regresi semua fase (169 pemeriksaan) lolos |

## Keputusan kecil selama pengerjaan

- Fase 0: preset memasang font **Figtree** (bukan Inter) dan komponen berbasis **Base UI** (`@base-ui/react`), bukan Radix. Font preset dipertahankan (menambah Inter = dependensi baru).
- Fase 0: hanya `--primary`/`--primary-foreground` yang diubah. Latar halaman `#F4F4F5` dipasang lewat kelas `bg-zinc-100` di layout (zinc-100 = `#F4F4F5`), bukan mengubah token preset.
- Fase 0: `ThemeProvider` bawaan template dihapus — aplikasi hanya tema terang.
- Fase 0: versi aplikasi untuk footer Akun di-inject sebagai `__APP_VERSION__` (Vite `define` dari `package.json`).
- Fase 0: `fleet-driver-handoff.zip` di-`.gitignore` (arsip duplikat isi paket).
- Fase 1: `shared/lib/api.ts` tidak bisa impor `features/auth`; token & handler 401 didaftarkan via `configureApiAuth({ getToken, onUnauthorized })`.
- Fase 1: `shared/lib/networkStatus.ts` (tambahan) — error `network` dari axios menandai offline sementara sampai ada respons/event `online` (SPEC C.6).
- Fase 1: `compressImage` menerima opsi `name` (nama file hasil `{field}.jpg`); fallback decode via `<img>` bila `createImageBitmap` gagal.
- Fase 2: sesuai screenshot, header merah (`layouts/AppHeader.tsx`) hanya tampil di Laporan (`/`); Service & Akun memakai header putih (`components/PageHeader.tsx`). BottomNav di semua halaman utama.
- Fase 2: `NetworkBadge` dibuat lebih awal di `features/upload-queue` karena dipakai header.
- Fase 2: auth sebagai store `useSyncExternalStore` di `tokenStorage.ts` (+ timer saat token kedaluwarsa, event `storage` antar tab). `endSession()` = hapus token + `queryClient.clear()` + handler `onSessionEnd` (dipakai cache offline di Fase 6). `onLogin` untuk fitur lain (bersihkan antrean driver lain di Fase 5).
- Fase 2: 422 login ditampilkan di bawah field `username`/`password`; error lain (jaringan/server) di bawah tombol Masuk.
- Uji otomatis memakai mock API lokal (meniru SPEC B) + Chrome headless; tidak ada file uji di repo (tidak menambah dependensi).
- Fase 3: `useVehicleLock({ hasLog, queuedToday })` menerima status dari pemanggil (ReportPage) — bukan tanpa argumen seperti SPEC — supaya `features/vehicle` tidak mengimpor balik `report`/`upload-queue` (hindari impor melingkar). Hasilnya tetap `{ locked }`.
- Fase 3: query key di `shared/lib/queryKeys.ts`; `PhotoSource`, label & urutan field foto di `shared/types/photo.ts` (dipakai report + upload-queue tanpa saling impor). `report/types.ts` me-re-export `PhotoSource`, `report/constants.ts` tetap punya `PHOTO_FIELDS` (label, ikon, wajib, hint).
- Fase 3: sebelum terkunci, kartu kendaraan menampilkan tombol "Ganti" (desain hanya menunjukkan versi terkunci). Saat terkunci: badge "Terkunci", drawer tidak dirender.
- Fase 3: judul grid selalu "Foto hari ini" (catatan HANDOFF), kanan: "Terkunci sampai kendaraan dipilih" / "Kamera atau galeri".
- Fase 3: `cleanupSelectedPlates()` disiapkan untuk menghapus pilihan kendaraan hari lama (dipanggil saat start di Fase 5/6).
- Fase 4: **IndexedDB** — `createStore()` idb-keyval hanya membuat 1 object store per DB, jadi `createStore('fleet-driver','drafts')` + `createStore('fleet-driver','upload-queue')` (SPEC) akan gagal untuk store kedua. Dibuat `shared/lib/idb.ts`: satu DB `fleet-driver` (versi 1) berisi store `drafts`, `upload-queue`, `cache`, dipakai lewat fungsi idb-keyval biasa (`fleetStore(name)`). Nama DB/store tetap sesuai SPEC.
- Fase 4: pratinjau lokal lewat `shared/hooks/useObjectUrls.ts` (registry object URL ber-reference count, revoke otomatis saat tidak dipakai/unmount; aman untuk StrictMode dan dipakai bersama kotak foto + drawer antrean).
- Fase 4: `postPhoto()` (FormData satu foto, `plate_number` opsional, `fuel_receipt_uploaded_at` = takenAt untuk Nota BBM, `onUploadProgress`) ditaruh di `features/upload-queue/services/uploadApi.ts` agar dipakai ulang oleh queueProcessor Fase 5.
- Fase 4: alur ambil foto di `usePhotoCapture` (validasi tipe → takenAt → kompres → draf). Galeri: `lastModified` dipakai bila hari ini (WIB) dan tidak di masa depan; selain itu waktu sekarang + toast peringatan.
- Fase 4: "Lihat foto" memakai `<dialog>` asli layar penuh (`PhotoViewer`). Input file memakai `sr-only` (bukan `hidden`) agar `.click()` aman di Safari iOS.
- Fase 4: SaveBar `sticky` tepat di atas BottomNav; hanya tampil setelah kendaraan dipilih / log ada.
- Fase 5: satu proses antrean per waktu = flag memori + `navigator.locks.request('upload-queue')`; setelah lock didapat item **dibaca ulang dari IndexedDB** (bukan snapshot memori) sehingga dua tab tidak mengirim dobel. Item `uploading` yang ditemukan pemegang lock = tertinggal → dikembalikan `pending`. Perubahan antrean disiarkan ke tab lain via `BroadcastChannel`.
- Fase 5: network/5xx → `pending`, attempts++, backoff 5 dtk → 15 dtk → 1 mnt → 5 mnt, putaran berhenti (timer menjadwalkan ulang). 422 → `failed` + pesan server (+ "Hubungi admin fleet untuk memperbaiki log." untuk `fuel_receipt_uploaded_at`), lanjut item berikutnya. 413 → kompres ulang 1280px/0.7 sekali (`shrunk`), gagal lagi → `failed`. 401 → item kembali `pending`, berhenti; interceptor ke /login.
- Fase 5: tambahan field item `lastAttemptAt` (untuk "Terakhir dicoba HH.mm") dan `shrunk` (413 sekali).
- Fase 5: `plate_number` diputuskan saat kirim: hanya bila cache `today-log` masih `null`; bila cache belum ada, `GET /activity-logs/today` dulu (`fetchTodayLog` dipindah ke `shared/lib/todayLogApi.ts` agar dipakai report + antrean).
- Fase 5: event `offline` membatalkan upload yang sedang berjalan (AbortController) → item langsung `pending`, tidak menunggu timeout 60 dtk.
- Fase 5: auth store memeriksa ulang localStorage saat `focus`/`visibilitychange`/`online`/`pageshow` (token yang dihapus manual di tab yang sama tidak memicu event `storage`). **Dibuang (penyederhanaan, 2026-12-04):** token dibaca sekali saat start lalu disimpan di memori; hanya event `storage` (tab lain) yang dipantau. Token kedaluwarsa ditangani `isAuthValid` saat render + 401 dari server.
- Fase 5: item network/5xx yang sudah dicoba tampil di drawer sebagai "Gagal N× · <alasan>" + Ulangi (sesuai desain 06), statusnya tetap `pending`. Banner: kuning bila ada item menunggu; merah "N foto gagal dikirim" bila hanya ada gagal/kedaluwarsa.
- Fase 5: sebelum log ada, kendaraan di kartu diambil dari item antrean hari ini (sudah terkunci) lalu pilihan driver. Progres N dari 4 = server + item antrean hari ini (tidak termasuk kedaluwarsa).
- Fase 5: `crypto.randomUUID` hanya di secure context → `shared/utils/id.ts` punya cadangan `getRandomValues` (tes via IP LAN http).
- Fase 6: `shared/lib/offlineCache.ts` memuat cache driver dari IndexedDB ke memori **sebelum render pertama** (`main.tsx`), karena `initialData` TanStack Query harus sinkron. Disimpan setelah GET vehicles/today dan setiap POST sukses (di queueProcessor). Cache `today` hari lain dihapus saat hydrate. Logout/401 → `clearDriverCache(driverId)` langsung di `endSession()` (mekanisme `onSessionEnd` dihapus karena tidak dipakai lagi).
- Fase 6: vite-plugin-pwa `registerType: 'prompt'`, `injectRegister: false`, registrasi via `virtual:pwa-register/react` di `components/PwaUpdater.tsx` (toast "Versi baru tersedia" + "Muat ulang", cek update tiap 1 jam). `clientsClaim: true` agar instal pertama langsung mengontrol halaman (foto ikut ter-cache); update tetap menunggu tombol Muat ulang.
- Fase 6: precache app shell tanpa font Noto Serif & subset Figtree non-latin. `navigateFallbackDenylist` untuk `/api/` & `/storage/`. Runtime cache hanya `/storage/*` (CacheFirst, 60 entri / 7 hari, status 0/200 karena gambar lintas origin = opaque). `/api/driver/*` tidak pernah di-cache SW (diverifikasi).
- Fase 6: `useInstallPrompt` (shared/hooks) menangkap `beforeinstallprompt` di level modul; kartu "Pasang di HP" di Login (`LoginPage` = LoginForm + InstallAppCard) hanya tampil bila bisa dipasang.
- Fase 6: `navigator.storage.persist()` dipanggil sekali setelah login sukses.
- Fase 6: bundle JS ±646 KB (207 KB gzip) memicu peringatan ukuran chunk Vite — tidak ada library yang ter-bundle utuh; dibiarkan (di-precache SW). **Diperbarui (performa, 2026-12-03):** chunk dipecah (`vite.config.ts` `codeSplitting.groups`): `react` (react-dom + react-router) dan `vendor` (base-ui, TanStack, axios, sonner, cn, lucide) terpisah dari kode app, sehingga rilis baru hanya mengubah chunk app (±26 KB gzip). Halaman Login, Service, Akun, Notifikasi dimuat lewat `lazy` router (loader `load*` di `index.ts` fitur — halaman **jangan** di-re-export statis dari index, nanti ikut chunk utama); Laporan tetap di chunk utama. Kamera (react-webcam) `React.lazy`, di-preload saat pilihan sumber foto dibuka. JS awal 704 → 650 KB (220 → 207 KB gzip); setelah React Compiler diaktifkan 674 KB (216 KB gzip) — kode memoisasi compiler. Semua chunk tetap di-precache SW. React Compiler: 111 komponen/hook ter-compile, 0 dilewati (4 blok `try/finally` diubah ke rantai promise).
- Fase 7: "Penyimpanan offline" = total ukuran foto antrean + draf di HP (default HANDOFF), bukan `navigator.storage.estimate()`: Chrome menambah padding besar untuk respons opaque (foto lintas origin yang di-cache SW) sehingga angka estimate bisa ratusan MB dan menyesatkan.
- Fase 7: Keluar → bila ada foto belum terkirim (menunggu/gagal) tampil drawer konfirmasi "Masih ada N foto belum terkirim. Keluar tetap menyimpannya di HP ini." dengan tombol utama "Tunggu sinyal". Tanpa antrean → langsung keluar.
- Fase 7: "Pasang aplikasi di HP": prompt instal bila tersedia; sudah terpasang → "Terpasang"; selain itu toast cara manual (iOS/browser lain).
- Fase 7: `today-log` `staleTime: 0` — cache offline tetap tampil seketika, tetapi selalu dicek ulang ke server saat Laporan dibuka (reload < 30 dtk sebelumnya tidak mengambil data baru).
- Fase 7: tombol "Ganti" berbentuk pil seperti badge "Terkunci" dengan area sentuh 44px; no polisi tidak boleh terlipat (cek 360px).
- Fase 7: audit otomatis di 360/390/430px: tanpa overflow horizontal, semua tombol/input punya nama aksesibel, target sentuh ≥ 44px, semua `<img>` punya `alt`.

## Review akhir (seluruh `src/`, checklist `.claude/commands/review.md`)

- Aturan domain 1–10, kontrak API, antrean/draf, offline, kualitas: diperiksa (grep mekanis + baca ulang logika antrean/draf/sesi). Hanya 5 endpoint; tanpa `fetch`/`any`/`toISOString`/`Content-Type` manual; impor antar fitur lewat `index.ts`; `shared/` tidak impor `features/`; satu komponen per file; semua object URL di-revoke.
- Diperbaiki: kompres ulang setelah 413 yang gagal kini menandai item `failed` (sebelumnya error lolos dan item tertahan); ekspor publik yang tidak dipakai dihapus (`getSelectedPlate`, `subscribeAuth`, `VehicleThumb` dari index); README template diganti.
- Regresi akhir: 169 pemeriksaan E2E (Fase 2–7, mock API + Chrome headless; Fase 6 di build produksi dengan service worker) lolos.

## Belum beres / perlu dicek user

- `npm audit`: 4 peringatan *moderate* dari `workbox-build` (dependensi `vite-plugin-pwa`, hanya saat build). Perbaikan otomatis menurunkan versi plugin → tidak dijalankan.
- Fase 2 (tes manual dengan backend asli): login benar/salah, rate limit 5x, akun nonaktif → 401 → login. Sudah lolos terhadap mock API, belum terhadap Laravel asli (CORS `api/*` perlu mengizinkan origin frontend).
- Fase 4 (tes manual di HP): kamera asli (`capture=environment`) dan pemilih galeri Android — di uji otomatis file disuntikkan langsung ke input.
- Fase 5: skenario "tutup app lalu buka lagi saat offline" butuh cache offline + service worker (Fase 6) — antrean di IndexedDB sudah terbukti bertahan; tampilan laporan offline diuji di Fase 6.
- Fase 6 (tes manual di HP): pasang dari Chrome Android, ikon & splash merah PB1, mode pesawat. Service worker butuh HTTPS atau localhost — untuk tes via IP LAN pakai `chrome://inspect` port forwarding atau tunnel HTTPS.
- iOS Safari tidak punya `beforeinstallprompt`: kartu "Pasang di HP" tidak muncul di iPhone (pasang manual lewat Share → Add to Home Screen).

## Notifikasi + Web Push (2026-12-03, branch `feat/service-notifikasi`)

- [x] Data dummy notifikasi diganti endpoint B.11 (`/notifications…`): daftar + "Muat lagi", tandai dibaca (optimistic) / tandai semua, state loading/error/kosong, waktu relatif, ikon per `type` (type tak dikenal → lonceng).
- [x] Badge belum dibaca dari `unread-count`: buka app, kembali terlihat, tiap 30 dtk, push masuk, setelah tandai dibaca; `setAppBadge` bila didukung.
- [x] `src/sw.ts`: `push` (showNotification + `push-received` ke semua tab) dan `notificationclick` (fokus tab yang ada → navigasi router, atau `openWindow`).
- [x] Langganan push (`usePushSubscription`): kartu "Notifikasi" di Akun (toggle + kirim uji + keterangan denied/iPhone), kirim ulang langganan saat app dibuka, DELETE langganan sebelum logout manual.
- [x] Komponen shadcn baru: `switch`.
- [x] `tsc -b`, lint, build lolos.
- [ ] Tes manual di HP (butuh HTTPS + backend dengan VAPID): supervisor menerima push saat driver lain mengajukan; driver menerima push saat di-approve; ketuk push → detail pengajuan yang benar (app tertutup dan terbuka); logout → langganan terhapus di server; iPhone: hanya setelah Tambahkan ke Layar Utama (iOS 16.4+).
- Catatan: belum ada ikon `badge` monokrom untuk status bar Android (sementara Android memakai ikon bawaan). Tambahkan `public/icons/badge-96x96.png` (putih transparan) lalu isi `badge` di `handlePush` (`src/sw.ts`).

## Foto pengajuan, Approval supervisor, penolakan (2026-12-04, branch `feat/service-notifikasi`)

- [x] Tipe: status `rejected`, field penolakan, `photo_counts`/`photos`, `driver.position` di pengajuan, `pending_approval_count` di `GET /me`.
- [x] Form Ajukan: kartu "Foto dokumentasi" (maks 4, kamera di dalam app / galeri multi-pilih, diperkecil 1600 px JPEG 0.8), dikirim dalam `POST /service-requests` multipart + progres. Ubah (pending): foto langsung lewat `/photos`. Jenis service yang tidak ada di `/service-types` tidak dikirim ulang.
- [x] Detail: kartu status 4 status (+ "Menunggu persetujuan admin", kotak alasan penolakan), grid foto + viewer geser, kartu "Bukti service" n/4 (upload per foto berurutan, progres, "Ulangi", 413 → kompres ulang sekali), tombol sesuai `serviceAbilities()` (Tolak + Approve, Hapus pengajuan saat ditolak, selesaikan nonaktif sampai ada foto bukti).
- [x] Bottom sheet Tolak (alasan wajib, n/300, 422 `reason`).
- [x] Halaman `/approval` (tab Perlu approve + badge, Riwayat per bulan, infinite scroll), menu bottom nav ke-5 untuk supervisor. Menu Service hanya pengajuan sendiri.
- [x] `GET /me` dimuat ulang saat kembali `visible`, setelah login, push `service_request_submitted`, approve/tolak (badge dikurangi di cache dulu).
- [x] Notifikasi `service_request_rejected` (ikon silang merah).
- [x] `CameraCapture`, `PhotoSourceOption` → `src/components/`; `usePhotoPicker` → `shared/hooks/` (galeri bisa multi-pilih); `supportsInAppCamera` → `shared/utils/camera.ts`. Perilaku Laporan tidak berubah.
- [x] `tsc -b`, lint, build lolos; React Compiler 0 komponen dilewati.
- [ ] Tes manual di HP (PWA standalone + backend asli): ajukan dengan 0/1/4 foto lewat kamera & galeri; foto ke-5 ditolak; ubah pending (tambah/hapus foto); supervisor approve & tolak (badge berkurang, push ke pengaju); 403 saat sudah diputuskan orang lain; pengajuan supervisor driver tidak muncul di Approval & tanpa tombol; bukti service + "Ulangi" saat sinyal putus (mode pesawat); selesaikan tanpa foto bukti (tombol nonaktif) dan dengan foto; riwayat & infinite scroll > 20 item.
- Catatan: upload foto Service hanya di memori — bila app ditutup sebelum terkirim, foto perlu diambil ulang (keputusan user).
