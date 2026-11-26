# Fleet Driver – PB1

PWA laporan harian driver CV. Putra Borneo Satu: login, pilih kendaraan, unggah 4 foto (odometer awal/akhir, BBM dari 0, nota BBM). Tetap bisa dipakai tanpa sinyal — foto disimpan di HP dan dikirim otomatis saat ada sinyal.

## Menjalankan

```bash
npm install
cp .env.example .env      # isi VITE_API_BASE_URL, mis. https://fleet.contoh.id/api/driver
npm run dev               # pengembangan (service worker tidak aktif)
npm run build && npm run preview   # uji PWA / offline
```

Perintah lain: `npm run lint`, `npx tsc -b --noEmit`.

## Dokumen

- `CLAUDE.md` — aturan proyek & aturan domain
- `HANDOFF.md` — urutan fase & checklist tes di HP
- `docs/SPEC.md` — spesifikasi & kontrak API
- `docs/PROGRESS.md` — status pengerjaan & keputusan
