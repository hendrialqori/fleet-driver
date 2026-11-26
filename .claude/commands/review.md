---
description: Review perubahan terhadap aturan domain di CLAUDE.md dan SPEC
argument-hint: [opsional: path atau fitur, mis. features/upload-queue]
allowed-tools: Bash(git diff:*), Bash(git status:*), Bash(git log:*), Read, Grep, Glob
---

Review kode untuk project Fleet-Driver PWA. Cakupan: $ARGUMENTS (bila kosong, gunakan `git diff` terhadap commit terakhir; bila belum ada git, review seluruh `src/`).

Baca `CLAUDE.md` dan bagian `docs/SPEC.md` yang relevan, lalu periksa:

1. **Aturan domain 1–10 di CLAUDE.md** — tunjukkan baris yang melanggar.
2. **Kontrak API** — field FormData, header, tidak set `Content-Type`, `plate_number` hanya upload pertama, `fuel_receipt_uploaded_at` dari `takenAt` dengan offset +07:00.
3. **Antrean & draf** — draf tidak masuk antrean sebelum Simpan; satu item per field; tidak ada upload ganda (lock); item `uploading` dipulihkan saat start; kedaluwarsa tidak dikirim; 401 tidak menghapus antrean.
4. **Offline** — tidak logout karena error jaringan; SW tidak cache `/api/driver/*`; cache per `driverId`.
5. **Kesesuaian desain** — bandingkan UI dengan screenshot di `docs/design/` (teks, urutan, status kotak foto, navigasi bawah).
6. **Kualitas** — tanpa `any`; impor antar fitur lewat index; `revokeObjectURL`; teks UI Bahasa Indonesia; aksesibilitas (label, aria-label, target ≥ 44px).

Jangan mengubah kode. Laporkan temuan diurutkan dari paling berat: file:baris, masalah, skenario gagalnya, dan saran perbaikan. Bila tidak ada temuan, katakan begitu.
