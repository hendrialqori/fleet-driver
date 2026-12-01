# Fleet Driver – PB1

PWA laporan harian driver CV. Putra Borneo Satu: login, pilih kendaraan, unggah 4 foto (odometer awal/akhir, BBM dari 0, nota BBM). Tetap bisa dipakai tanpa sinyal — foto disimpan di HP dan dikirim otomatis saat ada sinyal.

## Menjalankan

```bash
npm install
cp .env.example .env      # API lewat proxy Vite ke backend lokal http://localhost:8000
npm run dev               # pengembangan (service worker tidak aktif)
npm run build && npm run preview   # uji PWA / offline
```

Perintah lain: `npm run lint`, `npx tsc -b --noEmit`.

## Deploy

Ke server sendiri dengan Nginx (proxy `/api` & `/storage` ke Laravel, HTTPS Let's Encrypt): lihat [`docs/DEPLOY.md`](docs/DEPLOY.md). Di server cukup `./deploy/deploy.sh` (atau `./deploy/deploy.sh rollback`).

## Dokumen

- `CLAUDE.md` — aturan proyek & aturan domain
- `HANDOFF.md` — urutan fase & checklist tes di HP
- `docs/SPEC.md` — spesifikasi & kontrak API
- `docs/PROGRESS.md` — status pengerjaan & keputusan
- `docs/DEPLOY.md` — pasang & update di server (Nginx)
