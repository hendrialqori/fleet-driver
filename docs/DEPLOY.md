# Deploy ke server sendiri (Nginx)

Panduan ini untuk orang yang memasang Fleet Driver PWA di server Linux
(Ubuntu 22.04/24.04) dengan Nginx. Backend Laravel ada di server lain dengan
subdomain sendiri dan **tidak perlu diubah**.

## Gambaran

```
HP driver ──HTTPS──▶ app.example.com (server PWA, Nginx)
                       ├─ /            → file PWA (build Vite)
                       ├─ /api/*       ─┐ diteruskan (proxy) ke
                       └─ /storage/*   ─┘ https://api.example.com (Laravel)
```

Browser hanya berbicara dengan satu origin (`app.example.com`), jadi:

- tidak perlu CORS di Laravel;
- tombol "Unduh foto" bisa langsung menyimpan file;
- service worker bisa meng-cache foto untuk dipakai tanpa sinyal.

Ganti di seluruh panduan ini:

| Contoh | Isi dengan |
|---|---|
| `app.example.com` | domain PWA, mis. `driver.domainmu.com` |
| `api.example.com` | domain Laravel (sama dengan `APP_URL` backend) |

## 1. Prasyarat

- DNS: record `A` untuk `app.example.com` mengarah ke IP server PWA.
- Akses SSH dengan `sudo`.
- Port 80 dan 443 terbuka.
- Server PWA bisa mengakses `https://api.example.com` (cek:
  `curl -I https://api.example.com/api/driver/me` → harus `401`, bukan timeout).

## 2. Pasang paket

```bash
sudo apt update
sudo apt install -y nginx git certbot

# Node.js 22 (Vite butuh ≥ 20.19 / 22.12)
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs
node -v
```

## 3. Folder dan kode

```bash
sudo mkdir -p /var/www/fleet-driver
sudo chown "$USER": /var/www/fleet-driver

git clone <URL-REPO-GIT> /var/www/fleet-driver/repo
```

Repo privat: buat SSH key di server (`ssh-keygen -t ed25519`), lalu daftarkan
`~/.ssh/id_ed25519.pub` sebagai **Deploy key** (read-only) di GitHub/GitLab.

Script deploy memakai branch `main`. Branch lain: jalankan dengan
`BRANCH=nama-branch ./deploy/deploy.sh`.

## 4. Konfigurasi env

```bash
cd /var/www/fleet-driver/repo
cp .env.production.example .env.production
nano .env.production
```

```ini
VITE_API_BASE_URL=/api/driver
VITE_MEDIA_ORIGIN=https://api.example.com
```

`VITE_MEDIA_ORIGIN` **harus sama persis** dengan origin URL foto yang dikirim
Laravel (lihat `APP_URL` di `.env` backend, termasuk `https`). Kalau berbeda,
foto tidak lewat proxy dan unduh foto gagal.

`.env.production` hanya ada di server (sudah di `.gitignore`). Isinya ikut
masuk ke file JS publik, jadi jangan isi rahasia.

## 5. Sertifikat HTTPS (Let's Encrypt)

PWA, kamera di dalam app, dan service worker **wajib HTTPS**.

```bash
sudo certbot certonly --standalone -d app.example.com \
  --pre-hook "systemctl stop nginx" \
  --post-hook "systemctl start nginx"
```

Hook ikut tersimpan untuk perpanjangan otomatis (Nginx berhenti beberapa
detik setiap ±60 hari). Cek: `sudo certbot renew --dry-run`.

## 6. Nginx

```bash
cd /var/www/fleet-driver/repo/deploy/nginx
sudo cp fleet-driver-proxy.conf fleet-driver-headers.conf /etc/nginx/snippets/
sudo cp fleet-driver.conf /etc/nginx/sites-available/fleet-driver.conf

# Ganti domain contoh
sudo sed -i 's/app\.example\.com/driver.domainmu.com/g; s/api\.example\.com/api.domainmu.com/g' \
  /etc/nginx/sites-available/fleet-driver.conf /etc/nginx/snippets/fleet-driver-proxy.conf

sudo ln -s /etc/nginx/sites-available/fleet-driver.conf /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
```

## 7. Deploy pertama

```bash
cd /var/www/fleet-driver/repo
./deploy/deploy.sh
```

Script ini: `git pull` → `npm ci` → `npm run build` (cek tipe + build) →
menyimpan hasil di `releases/<waktu>-<commit>` → memindahkan symlink
`current` (yang dibaca Nginx) ke rilis baru. Lima rilis terakhir disimpan.

## 8. Cek setelah deploy

Di HP (Chrome Android) buka `https://app.example.com`:

- [ ] Login berhasil, nama driver tampil.
- [ ] Daftar kendaraan muncul, foto kendaraan tampil.
- [ ] Ambil foto lewat Kamera (izin kamera diminta) → Simpan → terkirim.
- [ ] Foto terkirim tampil di kotak; "Unduh foto" menyimpan file.
- [ ] Menu ⋮ Chrome → "Instal aplikasi" / kartu "Pasang di HP" muncul.
- [ ] Mode pesawat → app tetap terbuka; foto masuk antrean; sinyal kembali → terkirim.

Cek cepat dari server:

```bash
curl -I https://app.example.com/            # 200, Cache-Control: no-cache
curl -I https://app.example.com/sw.js       # 200, Cache-Control: no-cache
curl -I https://app.example.com/api/driver/me   # 401 (dari Laravel)
```

## Update dan rollback

```bash
cd /var/www/fleet-driver/repo
./deploy/deploy.sh            # versi terbaru dari branch main
./deploy/deploy.sh rollback   # kembali ke rilis sebelumnya
```

Tidak perlu reload Nginx. Driver yang sedang membuka app melihat toast
"Versi baru tersedia" → **Muat ulang**.

## Catatan untuk tim backend (opsional)

Backend tetap jalan tanpa perubahan. Satu hal yang perlu dicek: semua request
sekarang datang dari **IP server PWA**. Kalau batas percobaan login dihitung
per IP, semua driver berbagi satu batas. Supaya Laravel membaca IP asli
driver dari header `X-Forwarded-For`, daftarkan IP server PWA sebagai trusted
proxy (Laravel 11+: `bootstrap/app.php` →
`$middleware->trustProxies(at: ['IP_SERVER_PWA'])`).

## Masalah umum

| Gejala | Penyebab / solusi |
|---|---|
| `502 Bad Gateway` di `/api` | Server PWA tidak bisa menjangkau Laravel, atau SNI salah. Cek `curl -I https://api.example.com` dari server PWA dan `proxy_ssl_name` di `fleet-driver-proxy.conf`. |
| "Respons server tidak dikenali." | Proxy sampai ke situs lain di server Laravel. Pastikan `proxy_set_header Host` = domain Laravel. |
| Foto tidak tampil / "Foto tidak bisa diunduh langsung" | `VITE_MEDIA_ORIGIN` tidak sama dengan origin URL foto dari Laravel. Perbaiki `.env.production`, deploy ulang. |
| Upload gagal "Foto terlalu besar" (413) dari Nginx | Naikkan `client_max_body_size` di `fleet-driver.conf` (juga di Nginx server Laravel). |
| Perubahan tidak muncul di HP | Service worker lama masih aktif: tutup semua tab app lalu buka lagi, atau tekan "Muat ulang" di toast. |
| Kamera di dalam app tidak muncul, langsung kamera HP | Situs tidak dibuka lewat HTTPS. |
