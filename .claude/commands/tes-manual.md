---
description: Buat langkah tes manual di HP untuk fitur tertentu dari checklist HANDOFF
argument-hint: <fitur: auth | laporan | antrean | pwa | semua>
---

Buat panduan tes manual untuk **$ARGUMENTS** berdasarkan bagian "Checklist tes di HP" di `HANDOFF.md` dan kode yang sudah ada di `src/`.

Untuk setiap skenario tulis: persiapan (mis. mode pesawat, hapus token di DevTools → Application → Local Storage `fleet.auth`), langkah, hasil yang diharapkan, dan cara melihat buktinya (DevTools → Application → IndexedDB `fleet-driver`, tab Network, dsb.).

Sertakan cara menjalankan di HP: `npm run build && npm run preview -- --host`, lalu buka IP laptop dari Chrome Android di jaringan yang sama (service worker butuh HTTPS atau localhost; sebutkan opsi `chrome://inspect` port forwarding atau tunnel bila perlu).

Jangan mengubah kode.
