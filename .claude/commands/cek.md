---
description: Cek tipe, lint, dan build; perbaiki error yang ditemukan
allowed-tools: Bash(npm:*), Bash(npx:*), Read, Edit
---

Jalankan berurutan dan perbaiki setiap error sebelum lanjut ke langkah berikutnya:

1. `npx tsc -b --noEmit`
2. `npm run lint`
3. `npm run build`

Aturan perbaikan:
- Jangan pakai `any`, `@ts-ignore`, atau `eslint-disable` untuk membungkam error; perbaiki tipenya (`unknown` + penyempitan).
- Jangan mengubah file di `src/components/ui/` kecuali error berasal dari sana.
- Jangan mengubah perilaku fitur; bila perbaikan butuh keputusan perilaku, tanya user.

Akhiri dengan tabel singkat: perintah, hasil (lolos/gagal), jumlah error yang diperbaiki.
