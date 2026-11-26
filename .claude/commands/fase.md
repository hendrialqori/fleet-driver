---
description: Kerjakan satu fase dari HANDOFF.md (contoh /fase 3)
argument-hint: <nomor fase 1-7>
---

Kerjakan **Fase $ARGUMENTS** dari `HANDOFF.md` untuk project Fleet-Driver PWA.

Langkah:

1. Baca `CLAUDE.md`, `docs/PROGRESS.md`, bagian Fase $ARGUMENTS di `HANDOFF.md`, dan setiap bagian `docs/SPEC.md` yang dirujuk fase itu. Untuk Fase 5 baca juga alur di `docs/upload-flow.excalidraw` (JSON; lihat teks di elemen-elemennya).
   Lihat juga screenshot desain yang relevan di `docs/design/` (tabel "Screenshot" di HANDOFF menyebut layar per fase) dan cocokkan tata letak, teks, warna, serta status UI-nya.
2. Cek `docs/PROGRESS.md`: bila fase sebelumnya belum selesai, berhenti dan beri tahu user fase mana yang harus dikerjakan dulu.
3. Buat rencana singkat (daftar file yang akan dibuat/diubah) lalu langsung kerjakan. Jangan mengerjakan fase lain.
4. Ikuti struktur folder & aturan di `CLAUDE.md`. Fitur lain hanya diimpor lewat `@/features/<x>`. Tipe API dari `@/shared/types/api`.
5. Setelah selesai jalankan `npx tsc -b --noEmit` dan `npm run lint`; perbaiki semua error.
6. Periksa sendiri kriteria "Selesai bila" fase ini. Yang hanya bisa dicek di browser/HP: tulis sebagai langkah tes manual untuk user.
7. Perbarui `docs/PROGRESS.md`: centang fase, catat file utama, keputusan kecil yang kamu ambil, dan hal yang belum beres.

Bila spesifikasi ambigu atau bertentangan dengan `CLAUDE.md`, ikuti aturan domain di `CLAUDE.md` dan catat di PROGRESS; jangan mengubah backend atau menambah dependensi baru tanpa bertanya.

Akhiri dengan: ringkasan perubahan, langkah tes manual, dan perintah berikutnya yang disarankan (`/fase <n+1>`).
