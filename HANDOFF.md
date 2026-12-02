# HANDOFF — Fleet-Driver PWA

> **Untuk Claude Code.** User hanya akan berkata "baca HANDOFF.md". Itu berarti: **kerjakan seluruh project ini dari awal sampai selesai** mengikuti dokumen ini, tanpa menunggu perintah lain. User tidak akan menjalankan perintah apa pun sendiri.

## Cara kerja

1. Baca berurutan: `CLAUDE.md` → dokumen ini → `docs/SPEC.md` → `docs/PROGRESS.md`. Lihat `docs/design/00-overview.png`.
2. Lanjutkan dari fase pertama yang belum dicentang di `docs/PROGRESS.md` (bila semuanya kosong, mulai Fase 0).
3. Kerjakan fase **berurutan, otomatis lanjut** ke fase berikutnya setelah fase selesai. Jangan berhenti untuk minta konfirmasi di antara fase.
4. Setiap fase selesai bila:
   - `npx tsc -b --noEmit`, `npm run lint`, dan `npm run build` lolos;
   - kriteria "Selesai bila" fase itu terpenuhi (yang hanya bisa dicek di HP/browser → tulis di PROGRESS sebagai tes manual);
   - `docs/PROGRESS.md` diperbarui (centang, file utama, keputusan kecil, sisa masalah);
   - commit git: `feat(fase-N): <ringkasan>`.
5. Berhenti dan tanya user **hanya** bila: perintah gagal berulang dan tidak bisa diperbaiki, butuh dependensi di luar daftar `CLAUDE.md`, atau spesifikasi saling bertentangan dan aturan domain di `CLAUDE.md` tidak menjawabnya.
6. Setelah Fase 7: jalankan pemeriksaan seperti `/review` (lihat `.claude/commands/review.md`) terhadap seluruh `src/`, perbaiki temuannya, lalu beri user ringkasan akhir: cara menjalankan, isi `.env` yang perlu diisi, dan checklist tes di HP (bagian bawah dokumen ini).

Konteks sesi bisa habis di tengah jalan. Karena itu `docs/PROGRESS.md` adalah memori kerja: selalu perbarui sebelum pindah fase, sehingga sesi baru yang membaca HANDOFF bisa melanjutkan tepat dari situ.

## Isi folder ini (dari paket handoff)

| File | Fungsi |
|---|---|
| `HANDOFF.md` | Dokumen ini — instruksi kerja |
| `CLAUDE.md` | Aturan project (stack, struktur, aturan domain) |
| `docs/SPEC.md` | Spesifikasi lengkap: kontrak API + perilaku fitur |
| `docs/PROGRESS.md` | Status tiap fase (memori kerja) |
| `docs/upload-flow.excalidraw` | Flowchart upload online/offline (JSON; baca teks elemennya) |
| `docs/design/*.png` | Screenshot desain tiap layar (390×844 @2x) |
| `public/logo-pb1.png`, `public/icons/*` | Logo & ikon PWA (sudah jadi) |
| `src/assets/hornbill-white.png` | Aksen rangkong untuk header merah |
| `.env.example` | `VITE_API_BASE_URL` |
| `.claude/commands/*.md` | Slash command opsional untuk user (`/fase`, `/cek`, `/review`, …) |

**Jangan menghapus, memindahkan, atau menimpa file-file di atas.**

## Desain

Canvas sumber: https://claude.ai/artifact/8S9AJmXazo9bEFLePYYpXM (tidak perlu dibuka; screenshot sudah cukup).

| Screenshot | Layar | Fase |
|---|---|---|
| `docs/design/01-login.png` | Login + kartu "Pasang di HP" | 2, 6 |
| `docs/design/02-laporan-belum-pilih-kendaraan.png` | Laporan saat log `null` & belum pilih kendaraan (kotak terkunci) | 3 |
| `docs/design/03-pilih-kendaraan.png` | Drawer pilih kendaraan (cari, lokasi di kartu) | 3 |
| `docs/design/04-laporan-hari-ini.png` | Laporan: terkirim, draf, kosong opsional, Nota BBM + jam, kendaraan terkunci, Simpan Perubahan | 3, 4 |
| `docs/design/05-tambah-foto-kamera-galeri.png` | Drawer sumber foto (Kamera / Galeri) | 4 |
| `docs/design/06-offline-antrean-unggah.png` | Header Offline, banner antrean, drawer Antrian unggah | 5 |
| `docs/design/07-service.png` | Service "Segera hadir" | 2 |
| `docs/design/08-akun.png` | Akun | 7 |

Catatan: foto pada screenshot adalah placeholder gelap; data kendaraan adalah contoh. Di layar 02 label "Foto wajib" ditulis "Foto hari ini" seperti layar 04.

---

## Fase 0 — Setup project (dikerjakan Claude Code)

Folder ini **belum** berisi project Vite; hanya paket handoff. Bila `package.json` sudah ada, lewati langkah 1–2.

1. **Scaffold ke folder sementara** (karena root tidak kosong):
   - Cek opsi dulu: `npx shadcn@latest init --help`.
   - Jalankan `npx shadcn@latest init --preset b5AxXB7xfE --template vite` di dalam folder sementara `_scaffold/` (buat dulu, `cd` ke sana). Pakai opsi non-interaktif bila tersedia (`--yes` / `-y`, nama project); bila tetap muncul prompt, pilih default dan beri nama project `fleet-driver`.
   - Bila perintah membuat subfolder (mis. `_scaffold/fleet-driver/`), itulah sumbernya.
2. **Gabungkan ke root**: pindahkan semua isi hasil scaffold (termasuk dotfile seperti `.gitignore`) ke root project.
   - Bila nama file bentrok dengan file paket handoff: **file handoff menang** (jangan ditimpa).
   - Folder `public/` dan `src/` digabung (isi keduanya dipertahankan).
   - Hapus folder `_scaffold/`. Pastikan `node_modules` ada di root (jalankan `npm install` bila perlu).
3. Dependensi:
   ```bash
   npm i react-router axios @tanstack/react-query idb-keyval
   npm i -D vite-plugin-pwa
   npx shadcn@latest add button input label drawer badge progress sonner skeleton alert --yes
   ```
4. TypeScript `strict: true`; alias `@/` → `src/` berfungsi di Vite dan tsconfig.
5. Tema: di CSS tema (biasanya `src/index.css`) set `--primary: oklch(0.516 0.202 25.9);` (= `#C1121F`) dan `--primary-foreground: oklch(1 0 0);`. Token lain dari preset jangan diubah.
6. `src/vite-env.d.ts`: `interface ImportMetaEnv { readonly VITE_API_BASE_URL: string }`.
7. `cp .env.example .env` (bila `.env` belum ada). Tambahkan `.env` ke `.gitignore`.
8. Hapus contoh bawaan template yang tidak dipakai (mis. halaman/aset demo), **bukan** aset handoff.
9. Git: bila belum repo, `git init`; pastikan `.gitignore` berisi `node_modules`, `dist`, `.env`, `dev-dist`.
10. `npm run dev` bisa start (hentikan lagi), `tsc` + lint lolos → centang Fase 0 di PROGRESS → commit `chore(fase-0): setup project`.

---

## Fase 1–7

### Fase 1 — Fondasi `shared/`
- `shared/types/api.ts` (SPEC B.9)
- `shared/lib/api.ts` — axios + interceptor token + `ApiError` (SPEC A.4)
- `shared/lib/queryClient.ts` — `networkMode: 'offlineFirst'`, retry hanya network/server
- `shared/utils/datetime.ts` — `todayKeyWIB()`, `nowIsoWIB()`, format tanggal/jam id-ID Asia/Pontianak (SPEC C.9)
- `shared/utils/compressImage.ts` (SPEC C.4)
- `shared/hooks/useOnlineStatus.ts`

**Selesai bila:** unit kecil `datetime` & `compressImage` dicoba manual di console/dev page.

### Fase 2 — Auth + routing + layout
- `features/auth`: `tokenStorage`, `authApi`, `useLogin`, `useSession` (`GET /me`), `ProtectedRoute`, `GuestRoute`, `LoginForm`
- `layouts/AuthLayout`, `layouts/MainLayout` (header merah + aksen rangkong + BottomNav `Akun · Laporan · Service`)
- `App.tsx`: rute `/login`, `/`, `/service`, `/akun`
- `features/service`: halaman "Segera hadir"

**Selesai bila:** login sukses masuk ke `/`; error 422 tampil di bawah field; token kedaluwarsa/401 kembali ke login; refresh halaman tetap login.

### Fase 3 — Kendaraan + laporan (tampilan, tanpa upload)
- `features/vehicle`: `useVehicles`, `VehicleCard`, `VehiclePickerDrawer` (satu daftar, lokasi di tiap kartu, cari no polisi/merk), `useVehicleLock`
- `features/report`: `useTodayLog`, `PHOTO_FIELDS`, `PhotoGrid`, `PhotoSlot` (semua status), `ReportStatus` (N dari 4, terisi dari kiri), `EmptyVehicleCard`
- `useSlotStates` (sementara hanya dari `log.photos`)

**Selesai bila:** log `null` → layar "Belum pilih kendaraan", kotak terkunci; setelah memilih kendaraan kotak aktif; log ada → kendaraan terkunci, foto server tampil, Nota BBM menampilkan jam.

### Fase 4 — Ambil foto + draf + Simpan
- `PhotoSourceDrawer` (Kamera / Upload dari galeri / Lihat / Batalkan draf), `usePhotoPicker`
- `draftStore` + `useDrafts`, status `draft` di kotak
- `SaveBar`: "Simpan Perubahan" aktif hanya bila ada draf
- Sementara: `commitAll()` langsung memanggil POST satu per satu (antrean menyusul di Fase 5)

**Selesai bila:** foto dari kamera & galeri jadi draf, bisa diganti/dibatalkan, bertahan setelah reload; Simpan mengirim ke server dan kotak jadi "Terkirim".

### Fase 5 — Antrean upload
- `features/upload-queue`: `queueStore`, `queueProcessor`, `useUploadQueue`, `UploadQueueDrawer`, `OfflineBanner`, `NetworkBadge` (SPEC C.5, C.6)
- Ganti `commitAll()` → `enqueue()`; `useSlotStates` gabungkan server + antrean + draf
- Pemicu: enqueue, `online`, start app, `visibilitychange`, timer backoff; lock `navigator.locks`
- Penanganan 401 / 422 / 413 / network / kedaluwarsa (lihat `docs/upload-flow.excalidraw`)

**Selesai bila:** semua skenario di "Checklist tes" bagian Antrean lolos.

### Fase 6 — Cache offline + PWA
- `shared/lib/offlineCache.ts` + `initialData` untuk `vehicles` & `today-log` (SPEC C.7)
- `vite-plugin-pwa` (SPEC C.8): manifest pakai `public/icons/*`, toast versi baru
- `useInstallPrompt` + kartu "Pasang di HP" (Login) dan item di Akun
- `navigator.storage.persist()` setelah login

**Selesai bila:** `npm run build && npm run preview`, Lighthouse PWA installable, app terbuka dalam mode pesawat dengan data terakhir.

### Fase 7 — Akun + rapikan
- `features/account`: profil, antrean unggah, pasang aplikasi, penyimpanan offline, Keluar (konfirmasi bila antrean berisi)
- Skeleton loading, empty/error state, aksesibilitas, cek tampilan 360–430px

---

## Checklist tes di HP (Android Chrome)

Auth
- [ ] Login salah → "Username atau password salah." di bawah field username
- [ ] 5x salah → pesan rate limit (422)
- [ ] Buka app offline dengan token valid → tetap masuk, data dari cache
- [ ] Akun dinonaktifkan admin → request berikutnya 401 → ke login

Laporan
- [ ] Hari baru, belum pilih kendaraan → kotak terkunci
- [ ] Pilih kendaraan → ambil foto odometer awal → Simpan → log dibuat (201), kendaraan terkunci
- [ ] Foto dari galeri tanggal lain → peringatan "bukan dari hari ini"
- [ ] Ganti draf 2x lalu Simpan → yang terkirim foto terakhir
- [ ] Hanya Nota BBM terisi → toast "Foto BBM harus berpasangan…"
- [ ] Progres "N dari 4" terisi dari kiri

Antrean / offline
- [ ] Mode pesawat → ambil 2 foto → Simpan → "Menunggu sinyal" + banner kuning
- [ ] Tutup app, buka lagi (masih offline) → antrean masih ada
- [ ] Nyalakan sinyal → terkirim otomatis tanpa membuka app ulang (atau saat app dibuka)
- [ ] Nota BBM offline 10.00, terkirim 12.00 → admin melihat 10.00
- [ ] Putus sinyal di tengah upload → item kembali `pending`, tidak dobel
- [ ] Dua tab terbuka → tidak ada upload ganda
- [ ] Antrean dari kemarin → status kedaluwarsa, tidak dikirim
- [ ] Token dihapus manual saat antrean berisi → ke login → setelah login antrean lanjut

PWA
- [ ] Bisa dipasang dari Chrome ("Pasang di HP")
- [ ] Deploy versi baru → toast "Versi baru tersedia"
- [ ] Ikon & splash merah PB1 tampil benar

---

## Keputusan yang sudah diambil (jangan diubah tanpa diskusi)

- Ada tombol **Simpan Perubahan**; foto tidak langsung terkirim saat diambil.
- Kendaraan **tidak bisa diganti** setelah log hari ini ada.
- Pemilih kendaraan: satu daftar (tidak dikelompokkan), lokasi ditampilkan di tiap kartu.
- Panel progres sederhana "N dari 4 foto", tanpa badge/peringatan tambahan.
- Navigasi bawah 3 tab, Laporan di tengah; tidak ada drawer samping.
- ~~Service = "Segera hadir".~~ Diganti: pengajuan service kendaraan (docs/SPEC.md B.10 & C.11).
- Hanya Nota BBM yang menampilkan jam.

## Pertanyaan terbuka (pakai default ini, jangan berhenti untuk bertanya)

- Batas ukuran antrean: tidak ada batas; tampilkan ukuran total di Akun → "Penyimpanan offline".
- Versi di footer Akun: ambil dari `package.json` via `import.meta.env` / `define` di Vite.
