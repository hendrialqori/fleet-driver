# Prompt: Fleet-Driver PWA (frontend) + integrasi API driver

Bangun frontend PWA untuk driver CV. Putra Borneo Satu dan integrasikan dengan backend Laravel 12 yang sudah jadi. **Backend tidak boleh diubah**: ikuti kontrak API di bagian B persis. Semua teks UI dalam Bahasa Indonesia.

Kode lama berantakan dan tidak terstruktur; ini adalah penulisan ulang dengan struktur fitur yang jelas (bagian A.3).

---

## A. Proyek

### A.1 Stack

| Kebutuhan | Pilihan |
|---|---|
| Build | Vite + React + **TypeScript** (`.tsx` / `.ts`, `strict: true`), mengikuti template preset shadcn |
| UI | shadcn/ui: `npx shadcn@latest init --preset b5AxXB7xfE --template vite` |
| Routing | `react-router` |
| HTTP | `axios` (satu instance, lihat A.4) |
| Server state | `@tanstack/react-query` |
| Penyimpanan lokal | `idb-keyval` (antrean upload + cache offline) |
| PWA | `vite-plugin-pwa` (dev dependency; satu-satunya tambahan di luar daftar) |

Komponen shadcn yang dipakai: `button`, `input`, `label`, `drawer` (untuk pemilih kendaraan dan antrean upload), `badge`, `progress`, `sonner` (toast), `skeleton`, `alert`.

Jangan tambah state manager (Zustand/Redux). Antrean upload memakai store kecil + `useSyncExternalStore`.

### A.2 Rute

| Path | Halaman | Layout | Guard |
|---|---|---|---|
| `/login` | Login | `AuthLayout` | hanya jika belum login |
| `/` | Laporan hari ini | `MainLayout` | wajib login |
| `/service` | Pengajuan service milik sendiri | `MainLayout` | wajib login |
| `/approval` | Approval supervisor: tab "Perlu approve" / "Riwayat" (`?tab=riwayat`); tanpa `service-requests:approve` → `/service` | `MainLayout` | wajib login |
| `/notifikasi` | Notifikasi (C.12) | `MainLayout` | wajib login |
| `/service/baru` | Form "Ajukan service" | `MainLayout` (tanpa BottomNav) | wajib login |
| `/service/:id` | Detail pengajuan | `MainLayout` (tanpa BottomNav) | wajib login |
| `/service/:id/ubah` | Ubah pengajuan (pemilik & `pending`) | `MainLayout` (tanpa BottomNav) | wajib login |
| `/akun` | Akun | `MainLayout` | wajib login |

Navigasi bawah: `Akun · Laporan · Service · Notifikasi`; supervisor (`service-requests:approve`) 5 tab `Akun · Laporan · Service · Approval · Notifikasi`. Tidak ada drawer samping.

### A.3 Struktur folder

```
src/
├── features/
│   ├── auth/
│   │   ├── components/   # LoginForm.tsx, ProtectedRoute.tsx, GuestRoute.tsx
│   │   ├── hooks/        # useLogin.ts, useSession.ts (GET /me)
│   │   ├── services/     # authApi.ts, tokenStorage.ts
│   │   └── index.ts
│   ├── report/           # "Laporan hari ini" (endpoint activity-logs)
│   │   ├── components/   # ReportPage.tsx, PhotoGrid.tsx, PhotoSlot.tsx, PhotoSourceDrawer.tsx, ReportStatus.tsx, SaveBar.tsx, EmptyVehicleCard.tsx
│   │   ├── hooks/        # useTodayLog.ts, usePhotoPicker.ts, useDrafts.ts, useSlotStates.ts
│   │   ├── services/     # reportApi.ts, draftStore.ts
│   │   ├── types.ts      # SlotStatus, SlotState, PhotoSource
│   │   ├── constants.ts  # PHOTO_FIELDS (urutan, label, ikon, wajib/opsional)
│   │   ├── utils.ts      # missingPhotos(), isComplete(), fuelPairWarning()
│   │   └── index.ts
│   ├── vehicle/
│   │   ├── components/   # VehicleCard.tsx, VehiclePickerDrawer.tsx
│   │   ├── hooks/        # useVehicles.ts, useSelectedVehicle.ts
│   │   ├── services/     # vehicleApi.ts
│   │   └── index.ts
│   ├── upload-queue/
│   │   ├── components/   # UploadQueueDrawer.tsx, NetworkBadge.tsx, OfflineBanner.tsx
│   │   ├── hooks/        # useUploadQueue.ts
│   │   ├── services/     # queueStore.ts (idb-keyval), queueProcessor.ts
│   │   ├── types.ts      # QueueItem, QueueStatus
│   │   └── index.ts
│   ├── account/
│   │   ├── components/   # AccountPage.tsx, InstallAppItem.tsx
│   │   └── index.ts
│   └── service/
│       ├── components/   # ServicePage, ServiceCreatePage, ServiceEditPage, ServiceDetailPage, …
│       └── index.ts
├── shared/
│   ├── lib/              # api.ts (axios), queryClient.ts, offlineCache.ts
│   ├── types/            # api.ts (kontrak B.9: Driver, Vehicle, TodayLog, PhotoField, ...)
│   ├── hooks/            # useOnlineStatus.ts, useInstallPrompt.ts
│   └── utils/            # compressImage.ts, datetime.ts (zona Asia/Pontianak)
├── layouts/              # MainLayout.tsx (header merah + Outlet + BottomNav), AuthLayout.tsx
├── components/
│   └── ui/               # komponen shadcn
├── App.tsx               # router + providers
└── main.tsx              # render + registrasi service worker
```

Aturan: fitur lain hanya boleh mengimpor dari `features/<x>/index.ts`, bukan dari file dalam fitur itu.

### A.4 Klien HTTP (`shared/lib/api.ts`)

Prompt backend menyebut wrapper `fetch`; di proyek ini dipakai **axios** dengan perilaku yang sama:

- `baseURL: import.meta.env.VITE_API_BASE_URL`, header default `Accept: application/json`, `withCredentials: false`, `timeout` 60 detik.
- Interceptor request: tambah `Authorization: Bearer <token>` bila ada token yang belum kedaluwarsa.
- Untuk `FormData` **jangan set `Content-Type`**; biarkan axios/browser mengisi boundary.
- Interceptor response menormalkan error menjadi class `ApiError extends Error`:
  ```ts
  type ApiErrorKind = 'network' | 'unauthorized' | 'validation' | 'too_large' | 'server';
  class ApiError extends Error {
    kind: ApiErrorKind;
    status?: number;
    fieldErrors: Record<string, string[]>;
  }
  ```
  dengan aturan:
  - `kind: 'network'`: tidak ada respons (offline, timeout, DNS, CORS) → bisa dicoba ulang.
  - `kind: 'unauthorized'` (401) → hapus token + cache driver, `queryClient.clear()`, redirect `/login`. **Antrean upload tidak dihapus** (lihat C.6).
  - `kind: 'validation'` (422) → `fieldErrors = errors`, `message` = pesan pertama.
  - `kind: 'too_large'` (413) → body mungkin bukan JSON; pesan umum "Foto terlalu besar".
  - `kind: 'server'` (5xx) → bisa dicoba ulang.
- Upload memakai `onUploadProgress` untuk progres per kotak foto.

### A.5 Desain (sumber kebenaran: canvas "Fleet-Driver App")

Layar: Login, Laporan hari ini, Laporan sebelum pilih kendaraan, Drawer pilih kendaraan, Offline + antrean upload, Service, Akun.

- Warna utama `#C1121F`, latar `#F4F4F5`, teks `#18181B`, teks sekunder `#52525B`, garis `#E4E4E7`. Font Inter. Radius kartu 14–16px, tombol 12px, tinggi tombol utama 50px, target sentuh ≥ 44px.
- Header merah berisi avatar inisial (atau `driver.photo_url`), "Halo, {fullname}", tanggal hari ini (WIB), badge jabatan (C.10), status Online/Offline. Aksen rangkong `hornbill-white.png` di kanan header (dekoratif, `aria-hidden`).
- Kartu kendaraan menumpang di bawah header (margin negatif, `position: relative` agar tidak tertutup header).
- Logo PB1 di Login (lingkaran putih 72px) dan di footer Akun.

---

## B. Kontrak API (dari backend, jangan diubah)

### B.1 Dasar koneksi

- Base URL: `{APP_URL}/api/driver` (contoh: `http://localhost:8000/api/driver`) → `VITE_API_BASE_URL`.
- Selalu kirim `Accept: application/json`.
- Autentikasi JWT Bearer: `Authorization: Bearer <token>`. Tidak ada cookie, session, atau CSRF. Jangan kirim kredensial (cookie).
- Semua tanggal ISO 8601 dengan offset, contoh `2026-11-26T08:15:30+07:00`.
- URL foto (`photo_url`, `photos.*`) adalah URL publik absolut; pakai langsung di `<img src>`.
- "Hari ini" mengikuti zona waktu server **Asia/Pontianak (UTC+7)**, bukan zona HP.
- Hanya endpoint di bawah (laporan B.4–B.8, Service B.10). Tidak ada riwayat hari sebelumnya, refresh token, logout, atau ubah profil/password. Path `activity-logs` (nama lama) memang benar.

### B.2 Token

- Dari `POST /login`. Simpan `token`, `expiresAt = Date.now() + expires_in * 1000`, dan `driver` di `localStorage` (key `fleet.auth`).
- Berlaku default **7 hari**. Tidak ada refresh; setelah kedaluwarsa driver login ulang.
- Logout = hapus token di klien.
- Setiap **401** = token tidak valid/kedaluwarsa **atau akun dinonaktifkan admin** → hapus token, ke login.

### B.3 Format error

| Status | Arti | Body |
|---|---|---|
| 401 | Token tidak ada/tidak valid/kedaluwarsa, atau driver nonaktif | `{ "message": "Unauthenticated." }` |
| 422 | Validasi gagal | `{ "message": "<pesan pertama>", "errors": { "<field>": ["<pesan>"] } }` |
| 413 | Body terlalu besar | bisa bukan JSON |
| 500 | Error server | `{ "message": "Server Error" }` |

Pesan `errors` sudah Bahasa Indonesia; tampilkan apa adanya di bawah field terkait.

### B.4 `POST /login` (tanpa token)

Body JSON `{ "username": "budi", "password": "rahasia" }`. Username tidak peka huruf besar/kecil; password peka.

200:
```json
{
  "token": "eyJ...",
  "token_type": "Bearer",
  "expires_in": 604800,
  "driver": { "id": 12, "username": "budi", "fullname": "Budi Santoso", "position": "driver", "photo_url": null, "permissions": ["service-requests:create"] }
}
```

422 (semua di field `username`, kecuali field kosong):

| Kondisi | `errors` |
|---|---|
| Username kosong | `username: ["Username wajib diisi."]` |
| Password kosong | `password: ["Password wajib diisi."]` |
| Salah username/password | `username: ["Username atau password salah."]` |
| Akun belum diaktifkan | `username: ["Akun belum diaktifkan. Hubungi admin fleet."]` |
| 5x gagal | `username: ["Terlalu banyak percobaan login. Coba lagi dalam 57 detik."]` (422, bukan 429) |

### B.5 `GET /me` (token)

`{ "driver": { "id": 12, "username": "budi", "fullname": "Budi Santoso", "position": "driver", "photo_url": null, "permissions": ["service-requests:create"] } }`

`position`: `driver` | `supervisor-driver` — hanya untuk tampilan (`positionLabel()` di `features/auth/utils.ts`: "Driver" / "Supervisor Driver", nilai lain/kosong → "Driver"). Hak akses tetap dari `permissions`.

### B.6 `GET /vehicles` (token)

Array langsung (bukan `data`), semua kendaraan, urut `plate_number` A–Z:
```json
[
  { "id": 3, "plate_number": "KB 8082 CG", "brand_model": "Toyota Avanza",
    "location": { "id": 1, "name": "Pontianak" }, "photo_url": "http://.../xyz.jpg" },
  { "id": 5, "plate_number": "KB 1234 MP", "brand_model": "Mitsubishi L300",
    "location": null, "photo_url": null }
]
```

### B.7 `GET /activity-logs/today` (token)

`{ "log": null }` bila belum ada log hari ini, atau:
```json
{
  "log": {
    "id": 87,
    "plate_number": "KB 8082 CG",
    "refueled": true,
    "photos": {
      "fuel_from_zero": "http://.../a1.jpg",
      "odometer_start": "http://.../b2.jpg",
      "odometer_end": null,
      "fuel_receipt": "http://.../c3.jpg"
    },
    "fuel_receipt_uploaded_at": "2026-11-26T10:42:00+07:00",
    "created_at": "2026-11-26T07:05:12+07:00",
    "updated_at": "2026-11-26T10:42:05+07:00"
  }
}
```
- `plate_number` bisa `null` (kendaraan dihapus admin).
- `photos.*` = URL atau `null`.
- `fuel_receipt_uploaded_at` = waktu nota BBM, `null` bila belum ada.
- `created_at` = upload pertama hari ini (waktu mulai). `updated_at` = perubahan terakhir.

### B.8 `POST /activity-logs/today` (token, `multipart/form-data`)

Membuat log hari ini (upload pertama, **201**) atau memperbaruinya (**200**). Respons sama dengan B.7 dan selalu berisi `log`; pakai untuk memperbarui cache, tanpa GET ulang.

| Field | Tipe | Aturan |
|---|---|---|
| `plate_number` | string | **Wajib pada upload pertama hari ini.** Harus ada di `/vehicles`. Server membakukan format. Boleh dikirim lagi untuk mengganti kendaraan. |
| `odometer_start` | file | JPG/JPEG/PNG/WEBP, maks 5 MB |
| `odometer_end` | file | sama |
| `fuel_from_zero` | file | sama |
| `fuel_receipt` | file | sama |
| `fuel_receipt_uploaded_at` | ISO 8601 | Waktu foto nota diambil di HP. Harus tanggal hari ini (WIB), maks 5 menit di masa depan. Boleh dikirim sendiri untuk mengoreksi waktu nota yang sudah ada. Tanpa field ini, waktu nota = waktu server. |

Minimal satu field harus dikirim. Error 422 yang mungkin:

| Field | Pesan |
|---|---|
| `plate_number` | `No polisi wajib diisi untuk upload pertama hari ini.` |
| `plate_number` | `Format no polisi tidak valid. Contoh: KB 8082 CG.` |
| `plate_number` | `No polisi tidak terdaftar sebagai kendaraan.` |
| `<foto>` | `Foto harus berupa gambar.` / `Foto harus berformat JPG, PNG, atau WEBP.` / `Ukuran foto maksimal 5 MB.` |
| `photos` | `Kirim no polisi atau minimal satu foto.` |
| `fuel_receipt_uploaded_at` | `Format waktu nota BBM tidak valid.` |
| `fuel_receipt_uploaded_at` | `Waktu nota BBM tidak boleh di masa depan.` |
| `fuel_receipt_uploaded_at` | `Waktu nota BBM harus tanggal hari ini.` |
| `fuel_receipt_uploaded_at` | `Unggah foto nota BBM bersama waktunya.` |

### B.9 Kontrak TypeScript (`shared/types/api.ts`)

```ts
export type PhotoField = 'odometer_start' | 'odometer_end' | 'fuel_from_zero' | 'fuel_receipt';

export interface Driver {
  id: number;
  username: string;
  fullname: string;
  photo_url: string | null;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  token_type: 'Bearer';
  expires_in: number; // detik
  driver: Driver;
}

export interface MeResponse {
  driver: Driver;
}

export interface Vehicle {
  id: number;
  plate_number: string;
  brand_model: string;
  location: { id: number; name: string } | null;
  photo_url: string | null;
}

export type VehiclesResponse = Vehicle[];

export interface TodayLog {
  id: number;
  plate_number: string | null;
  refueled: boolean;
  photos: Record<PhotoField, string | null>;
  fuel_receipt_uploaded_at: string | null; // ISO 8601
  created_at: string; // ISO 8601, upload pertama hari ini
  updated_at: string; // ISO 8601, perubahan terakhir
}

export interface TodayLogResponse {
  log: TodayLog | null; // POST selalu mengembalikan log (tidak null)
}

export interface ValidationErrorBody {
  message: string;
  errors: Record<string, string[]>;
}
```

---

### B.10 Service (pengajuan service kendaraan, token)

Base URL sama (`/api/driver`). Tanggal dikirim `YYYY-MM-DD`, waktu di respons ISO 8601 (+07:00). Tipe di `shared/types/api.ts` (`ServiceRequest`, `ServiceType`, `Paginated<T>`, body).

| Kebutuhan | Method & URL |
|---|---|
| Daftar "Pengajuan saya" (menu Service) | `GET /service-requests?page=` (20/halaman) |
| Approval › Perlu approve (supervisor; selain itu 403) | `GET /service-requests?scope=approval&page=` (terlama dulu; tanpa pengajuan supervisor driver) |
| Approval › Riwayat (supervisor) | `GET /service-requests?scope=approval-history&page=` (keputusan terbaru dulu) |
| Badge Approval | `GET /me` → `driver.pending_approval_count` |
| Jenis service (checkbox) | `GET /service-types` → `[{ value, label }]` (urutan = urutan tampil) |
| Kirim | `POST /service-requests` **multipart** (+ `documentation_photos[]` maks 4) → 201 `{ service_request }` |
| Detail | `GET /service-requests/{id}` → `{ service_request }` (404 bila bukan miliknya, kecuali supervisor) |
| Ubah (pending) | `PUT /service-requests/{id}` JSON tanpa foto → `{ service_request }` (mengganti SELURUH isi: selalu kirim form lengkap) |
| Hapus (pending / rejected) | `DELETE /service-requests/{id}` → 204 |
| Approve (supervisor) | `POST /service-requests/{id}/approval` tanpa body |
| Tolak (supervisor) | `POST /service-requests/{id}/rejection` `{ reason }` (wajib, maks 300) → `{ service_request }` |
| Tambah 1 foto | `POST /service-requests/{id}/photos` multipart `type` (`documentation` saat pending / `proof` saat approved) + `photo` (JPG/PNG/WEBP, maks 5 MB) → 201 `{ photo }`; foto ke-5 → 422 `errors.photo` |
| Hapus 1 foto | `DELETE /service-requests/{id}/photos/{photoId}` → 204 |
| Unduh PDF (completed) | `GET /service-requests/{id}/pdf` → `application/pdf`, nama file di `Content-Disposition`; 403 `{ message }` bila belum selesai / bukan pengaju atau supervisor |
| Selesaikan (approved) | `POST /service-requests/{id}/completion` `{ returned_at: "YYYY-MM-DD HH:MM" }` (≥ jam pergi / tanggal service, ≤ sekarang, minimal 1 foto bukti → selain itu 422 `returned_at` / `proof_photos`) |

- Daftar: `{ data, current_page, last_page, per_page, total }`.
- Body `POST`/`PUT`: `plate_number` (wajib, dari `/vehicles`), `service_date` (wajib), `complaint` (wajib, maks 2000), `departure_time` (`HH:MM`, opsional), `workshop_name` (maks 255, opsional), `service_types` (array `value`, opsional, tanpa dobel; value tak dikenal → 422 `service_types.N`; "Lainnya" sudah dihapus — jenis lama yang tidak ada di `/service-types` tidak dikirim ulang). `POST` multipart: array per item (`service_types[]=…`, `documentation_photos[]=<file>`); jam pulang tidak dikirim.
- Status: `pending` → `approved` → `completed`, atau `pending` → `rejected` (**final**: terkunci, pengaju hanya bisa melihat alasan dan menghapus). Field penolakan: `rejected_at`, `rejection_reason`, `rejector_name`, `rejector_role`. Tidak ada item tambahan setelah service: pekerjaan tambahan diajukan sebagai pengajuan baru.
- **Foto**: `photo_counts: { documentation, proof }` di daftar & detail; `photos: { documentation: [...], proof: [...] }` (`{ id, url, thumbnail_url, created_at }`) **hanya** di detail dan respons aksi. Grid memakai `thumbnail_url`, viewer `url`. Maks 4 per jenis. Pengajuan milik `supervisor-driver` hanya diputuskan admin (admin app).
- **Hak akses** dari `driver.permissions` (respons login / `GET /me`); respons pengajuan tidak membawa flag hak akses. Semua driver punya `service-requests:create`, supervisor juga `service-requests:approve`. Pemilik = `service_request.driver.id === me.id`. Dihitung di `serviceAbilities()` (`features/service/utils.ts`):
  - Ajukan service: punya `service-requests:create`.
  - Ubah: pemilik dan `pending`. Hapus: pemilik dan (`pending` atau `rejected`).
  - Menu Approval: punya `service-requests:approve`. Tolak + Approve: punya izin itu, bukan pemilik, `driver.position !== 'supervisor-driver'`, dan `pending`.
  - Tambah/hapus foto dokumentasi: pemilik dan `pending`. Kartu "Bukti service" + tambah/hapus: pemilik dan `approved` (saat `completed` hanya-baca).
  - Isi jam pulang & selesaikan: pemilik dan `approved`; tombol nonaktif sampai ada ≥ 1 foto bukti ("Upload minimal 1 foto bukti service").
  - Unduh PDF: `completed` dan (pemilik atau punya `service-requests:approve`).
  - Server memeriksa aturan yang sama → `403` + pesan bila tidak boleh.
- `vehicle`/`driver` bisa `null` (pakai `plate_number`). `approver_role`: `supervisor` / `admin` → "Supervisor" / "Admin".
- Error: 401 seperti fitur lain; 403/404 `{ message }` → tampilkan apa adanya lalu muat ulang data; 422 → pesan di bawah field (`service_types.N` ke field induk). 403/404 tidak di-retry otomatis.

### B.11 Notifikasi & Web Push (token)

Base URL sama (`/api/driver`). Tipe di `shared/types/api.ts` (`DriverNotification`, `NotificationsResponse`, …). Notifikasi dibuat server lewat queue (bisa terlambat beberapa detik), disimpan untuk halaman Notifikasi dan dikirim sebagai push.

| `type` | Penerima | Kapan |
|---|---|---|
| `service_request_submitted` | Supervisor (kecuali pengajunya sendiri; bukan untuk pengajuan supervisor driver) | Pengajuan service baru, menunggu approve |
| `service_request_approved` | Driver pengaju | Pengajuannya di-approve (supervisor di PWA / admin di website) |
| `service_request_rejected` | Driver pengaju | Pengajuannya ditolak (isi notifikasi memuat alasan) |

`type` bisa bertambah → ikon umum. Push uji: `type: "test"`, `service_request_id: null`.

| Kebutuhan | Method & URL |
|---|---|
| Daftar | `GET /notifications?page=` (20/halaman, terbaru dulu) → `{ data: [{ id (uuid), type, title, description, service_request_id, read, created_at }], current_page, last_page, per_page, total, unread_count }` |
| Jumlah belum dibaca (badge) | `GET /notifications/unread-count` → `{ unread_count }` |
| Tandai dibaca | `POST /notifications/{id}/read` → 204 (milik driver lain → 404) |
| Tandai semua dibaca | `POST /notifications/read-all` → 204 |
| Kunci VAPID | `GET /push-subscriptions/public-key` → `{ public_key: string \| null }` (`null` = push belum diatur: pengaturan push disembunyikan) |
| Daftarkan HP ini | `POST /push-subscriptions` body `subscription.toJSON()` → 204 (422 bila tidak valid) |
| Hapus langganan HP ini | `DELETE /push-subscriptions` body `{ endpoint }` → 204 |
| Kirim push uji | `POST /push-subscriptions/test` → `{ sent, failed, expired }` |

Payload push (diterima `src/sw.ts`): `{ title, body, type, service_request_id, tag }` (`tag` = `<type>-<id>`).

## C. Perilaku fitur

### C.1 Aturan bisnis laporan

- Satu log per driver per hari. Upload pertama membuat log; upload berikutnya memperbarui log yang sama.
- Foto boleh diunggah **bertahap** sepanjang hari. Foto yang dikirim lagi **mengganti** foto lama; foto yang tidak dikirim tetap.
- **Ada tombol "Simpan Perubahan"** (keputusan produk, agar foto yang salah bisa diganti sebelum terkirim). Alurnya:
  1. Foto yang diambil/dipilih menjadi **draf**: tersimpan di HP, belum masuk antrean, belum dikirim.
  2. Draf bisa diganti (ambil foto lagi) atau dibatalkan kapan saja.
  3. Menekan **Simpan Perubahan** memindahkan semua draf ke antrean upload (C.5) sekaligus, lalu antrean mengirimnya. Berlaku juga saat offline: draf pindah ke antrean dan dikirim saat ada sinyal.
  4. API tetap sama: tidak ada endpoint submit, "Simpan" hanya memicu `POST /activity-logs/today` untuk foto-foto draf.

Draf (`features/report/services/draftStore.ts`):
- Disimpan di idb-keyval `createStore('fleet-driver', 'drafts')`, key `{driverId}:{dayKey}:{field}`, isi `{ field, blob, source, takenAt, dayKey }`, supaya tidak hilang bila aplikasi tertutup.
- Satu draf per field; draf baru mengganti draf lama.
- Draf dengan `dayKey` lama dihapus otomatis saat aplikasi dibuka (tampilkan toast "Draf foto kemarin dihapus karena belum disimpan").
- Hook `useDrafts()` → `{ drafts, setDraft(field, data), discardDraft(field), commitAll() }`. `commitAll()` = `enqueue()` setiap draf lalu hapus drafnya.

Tombol di bawah grid (di atas navigasi bawah), sesuai desain:
- Ada draf → tombol merah aktif "Simpan Perubahan" + keterangan "N foto belum disimpan".
- Tidak ada draf → tombol disabled (abu-abu) + keterangan "Semua foto sudah disimpan" (atau "N foto menunggu sinyal" bila antrean berisi).
- Saat proses → spinner singkat, lalu toast "Foto disimpan" (online) atau "Foto disimpan di HP, dikirim saat ada sinyal" (offline).
- Pindah tab / menutup aplikasi dengan draf tidak perlu dicegah (draf tersimpan), tapi tab Laporan di navigasi bawah diberi titik kuning bila ada draf.

`features/report/constants.ts`, urutan grid 2×2 sesuai desain:

| Field | Label | Ikon | Sifat |
|---|---|---|---|
| `odometer_start` | Odometer awal | gauge | Wajib |
| `odometer_end` | Odometer akhir | gauge | Wajib |
| `fuel_from_zero` | BBM dari 0 | fuel | Opsional, berpasangan dengan nota |
| `fuel_receipt` | Nota BBM | receipt | Opsional, berpasangan dengan BBM dari 0 |

`features/report/utils.ts`:
```ts
import type { PhotoField } from '@/shared/types/api';

/** Foto server atau antrean: truthy = kotak terisi. */
export type PhotoPresence = Record<PhotoField, unknown>;

export function missingPhotos(photos: PhotoPresence): PhotoField[] {
  const missing: PhotoField[] = [];
  if (!photos.odometer_start) missing.push('odometer_start');
  if (!photos.odometer_end) missing.push('odometer_end');
  if (photos.fuel_receipt && !photos.fuel_from_zero) missing.push('fuel_from_zero');
  if (photos.fuel_from_zero && !photos.fuel_receipt) missing.push('fuel_receipt');
  return missing;
}

export const isComplete = (photos: PhotoPresence): boolean => missingPhotos(photos).length === 0;
```
`photos` di sini adalah gabungan foto server **dan** foto yang masih di antrean (C.5), supaya status kelengkapan langsung berubah saat foto diambil walau offline.

Panel progres di kartu kendaraan (`ReportStatus`) tetap sederhana, sesuai desain:
- Baris "Laporan hari ini" + "**N** dari 4 foto" (N = kotak terisi di server + antrean; **draf belum dihitung**).
- 4 segmen progres yang terisi **berurutan dari kiri** sebanyak N, apa pun urutan fotonya diunggah (mis. 2 foto terisi → 2 segmen pertama merah). Segmen tidak dipetakan ke kotak tertentu.
- Jangan tambah badge/teks lain di panel ini. Peringatan pasangan BBM (hanya salah satu foto BBM terisi) ditampilkan sebagai toast setelah foto masuk antrean: "Foto BBM harus berpasangan: tambahkan {label yang kurang}."

### C.2 Alur aplikasi

1. **Buka aplikasi**: token ada dan belum kedaluwarsa → tampilkan data cache segera, lalu `GET /me` di latar — **cukup sekali per app dibuka** (tanpa refetch saat fokus/online/pindah halaman; setelah login tidak dipanggil karena data dari respons `/login`). 401 → login. Tanpa token / kedaluwarsa → login. Offline → tetap masuk dengan cache (jangan logout karena error jaringan).
2. **Login** → simpan token + `driver` → `/`. Tampilkan error 422 di bawah field (`username` / `password`). Tombol "Masuk" disabled + spinner saat request.
3. **Laporan**: `GET /activity-logs/today` dan `GET /vehicles` paralel (dua `useQuery`).
   - `log === null` dan belum ada kendaraan terpilih → layar "Belum pilih kendaraan" (kotak foto terkunci, tombol "Pilih kendaraan").
   - `log === null` tapi kendaraan sudah dipilih → kotak foto aktif; upload pertama mengirim `plate_number` + foto dalam **satu request**.
   - `log` ada → kartu kendaraan dari `log.plate_number` (dicocokkan ke `/vehicles` untuk `brand_model`/foto), badge "Terkunci" (ikon gembok, **tanpa tombol Ganti**), 4 kotak foto, progres.
   - `log.plate_number === null` (kendaraan dihapus admin) → kartu menampilkan "Kendaraan tidak ditemukan. Hubungi admin fleet." Tetap terkunci, tidak bisa memilih ulang.
4. **Ambil foto** (kamera atau upload dari galeri) → kompres → jadi **draf** → driver menekan **Simpan Perubahan** → masuk antrean → kirim (C.1, C.4, C.5).
5. **Logout** (Akun) → hapus token + cache driver. Jika antrean masih berisi item, tampilkan konfirmasi "Masih ada N foto belum terkirim. Keluar tetap menyimpannya di HP ini." dan sarankan menunggu sinyal.

### C.3 Pemilih kendaraan (`VehiclePickerDrawer`)

- shadcn `Drawer` dari bawah; judul "Pilih kendaraan", kolom cari, jumlah hasil, daftar.
- Cari berdasarkan `plate_number` dan `brand_model` (abaikan spasi dan huruf besar/kecil: "kb8082" cocok dengan "KB 8082 CG").
- **Satu daftar saja, tidak dikelompokkan**; urutan mengikuti API (`plate_number` A–Z).
- Tiap kartu: foto kendaraan (`photo_url`) atau ikon truk, no polisi (tebal), `brand_model`, baris lokasi dengan ikon pin (`location.name`, atau "Tanpa lokasi" bila `null`), radio terpilih.
- **Tidak ada status "Sedang dipakai"** (API tidak menyediakannya; hapus dari desain).
- Tombol bawah "Pakai {plate}".
- Kendaraan terpilih disimpan di `localStorage` (`fleet.selectedPlate:{driverId}:{tanggalWIB}`).
- **Kendaraan terkunci untuk hari ini** begitu salah satu kondisi ini terpenuhi:
  - `GET /activity-logs/today` mengembalikan `log` (bukan `null`), atau
  - antrean upload hari ini sudah berisi item (Simpan pertama sudah ditekan tapi belum sampai ke server, mis. offline).
- Saat terkunci: tombol "Ganti" disembunyikan, `VehiclePickerDrawer` tidak bisa dibuka, kartu kendaraan menampilkan badge "Terkunci". Selector `useVehicleLock()` → `{ locked: boolean }` di `features/vehicle`.
- Sebelum terkunci (log `null`, antrean kosong) driver bebas memilih/mengganti kendaraan, termasuk saat masih ada draf.
- Frontend **tidak pernah** mengirim `plate_number` untuk mengganti kendaraan; meskipun API mengizinkannya, ini aturan produk.
- Daftar kendaraan di-cache (C.7) supaya bisa dipilih saat offline.
- Kosong: "Kendaraan tidak ditemukan. Cek lagi no polisinya, atau hubungi admin."

### C.4 Ambil foto: 2 mode (kamera dan upload)

Mengetuk kotak foto membuka `PhotoSourceDrawer` (shadcn `Drawer`, judul = label kotak, mis. "Nota BBM"):

| Pilihan | Ikon | Input |
|---|---|---|
| **Kamera** | camera | Kamera di dalam app (`react-webcam`, `getUserMedia`, kamera belakang ±1920×1080, `components/CameraCapture.tsx`). Bila tidak didukung (bukan HTTPS / tanpa `getUserMedia`) langsung, atau bila gagal/izin ditolak lewat tombol "Pakai kamera HP": `<input type="file" accept="image/*" capture="environment">` |
| **Galeri** | image | `<input type="file" accept="image/jpeg,image/png,image/webp">` (tanpa `capture`) |
| Lihat foto *(hanya bila kotak sudah terisi)* | eye | buka pratinjau layar penuh |
| Unduh foto *(hanya bila kotak sudah terisi: draf, antrean, atau terkirim)* | download | draf/antrean: Blob dari IndexedDB langsung disimpan (`<a download>`, bisa offline); terkirim: foto server diambil sebagai Blob (tanpa token), bila gagal (CORS/offline) toast dengan tombol "Buka foto" (tab baru). Nama file `{PLAT}_{YYYY-MM-DD}_{label}.jpg` |
| Batalkan draf *(hanya bila kotak berstatus draf)* | x | hapus draf, kotak kembali ke foto server / kosong |
| Batal | | tutup drawer |

- Dua `<input>` tersembunyi dipicu dari tombol drawer. Panggilan `.click()` harus terjadi langsung di handler klik (jangan setelah `await`) agar tidak diblokir browser.
- Setelah memilih, reset `input.value = ''` supaya file yang sama bisa dipilih lagi.
- `usePhotoPicker(field)` mengembalikan `{ openCamera, openGallery, inputs }` dan memanggil `onPicked(file, source)`. `source: PhotoSource = 'camera' | 'gallery'`.
- Validasi awal di klien: tipe harus gambar, bila gagal decode (mis. HEIC) tampilkan "Format foto tidak didukung. Pakai JPG, PNG, atau WEBP."

Kompres (`shared/utils/compressImage.ts`, berlaku untuk kedua mode):
- `createImageBitmap(file, { imageOrientation: 'from-image' })` → canvas, sisi terpanjang 1600px, JPEG kualitas 0.8; bila masih > 4,5 MB turunkan kualitas bertahap sampai 0.5. Hasil `File` bernama `{field}.jpg`.
- `compressImage(file: File, opts?: { maxSide?: number; quality?: number }): Promise<File>`.

Waktu foto (`takenAt`, ISO +07:00 via `shared/utils/datetime.ts`):
- **Kamera** → waktu sekarang.
- **Galeri** → `file.lastModified` bila tanggal WIB-nya = hari ini dan tidak di masa depan; selain itu pakai waktu sekarang dan tampilkan toast "Foto ini bukan dari hari ini. Pastikan foto yang benar."
- Untuk `fuel_receipt`, `takenAt` dikirim sebagai `fuel_receipt_uploaded_at` (C.5).
- Hasil kompres disimpan sebagai **draf** (C.1), bukan langsung ke antrean.

Pratinjau lokal pakai `URL.createObjectURL(blob)`; panggil `revokeObjectURL` saat diganti/dilepas.

### C.5 Antrean upload (`features/upload-queue`)

Setiap foto yang sudah di-**Simpan** **selalu** lewat antrean, online maupun offline (tidak ada jalur upload terpisah). Draf tidak pernah masuk antrean sebelum tombol Simpan ditekan.

Penyimpanan: `createStore('fleet-driver', 'upload-queue')` dari `idb-keyval`. Item:
```ts
// features/upload-queue/types.ts
export type QueueStatus = 'pending' | 'uploading' | 'failed' | 'expired';

interface QueueItemBase {
  id: string;              // crypto.randomUUID()
  driverId: number;
  dayKey: string;          // 'YYYY-MM-DD' WIB saat dibuat
  plateNumber: string | null; // kendaraan terpilih saat dibuat
  status: QueueStatus;
  attempts: number;
  lastError: string | null;
  nextAttemptAt: number | null; // epoch ms
  createdAt: number;       // epoch ms
}

export interface PhotoQueueItem extends QueueItemBase {
  kind: 'photo'; // satu-satunya jenis item
  field: PhotoField;
  blob: File;              // hasil kompres
  source: PhotoSource;     // 'camera' | 'gallery'
  takenAt: string;         // ISO +07:00
}

export type QueueItem = PhotoQueueItem;
```

Aturan:
- **Satu item per field**: foto baru untuk field yang sama mengganti item `pending`/`failed` sebelumnya (foto terbaru yang menang, sama seperti server).
- Kirim **satu request per item, berurutan** (progres per kotak, risiko 413 kecil).
- Isi request:
  - `kind: 'photo'` → file di field-nya. Untuk `fuel_receipt` sertakan `fuel_receipt_uploaded_at = takenAt`.
  - Sertakan `plate_number = plateNumber` **hanya** bila cache `log` hari ini masih `null` (upload pertama). Setelah log ada, jangan kirim `plate_number`.
- Sukses (200/201) → hapus item, `queryClient.setQueryData(['today-log', driverId], res.data)`, simpan ke cache offline.
- Gagal:
  - `network` / `server` → `pending`, `attempts++`, jeda 5 dtk → 15 dtk → 1 mnt → 5 mnt (maks).
  - `validation` (422) → `failed`, simpan `lastError` = pesan server; tidak dicoba otomatis. Driver bisa "Ulangi" atau ambil foto baru. Untuk error waktu nota BBM tampilkan juga "Hubungi admin fleet untuk memperbaiki log."
  - `too_large` (413) → kompres ulang lebih kecil (sisi 1280px, kualitas 0.7) lalu coba sekali lagi; masih gagal → `failed`.
  - `unauthorized` (401) → hentikan antrean, biarkan item, ke login.
- **Ganti hari**: sebelum mengirim, item dengan `dayKey` ≠ tanggal WIB sekarang → `expired`, tidak dikirim (kalau dikirim, foto odometer kemarin akan masuk ke log hari ini). Tampilkan "Foto dari {tanggal} tidak bisa dikirim lagi. Hubungi admin fleet." dengan tombol "Hapus".
- Item milik `driverId` lain diabaikan (dan dibersihkan saat login driver lain).
- Pemicu proses: item baru masuk, event `online`, aplikasi dibuka, `visibilitychange` ke `visible`, dan timer `nextAttemptAt`. Satu proses berjalan dalam satu waktu (flag in-memory + `navigator.locks.request('upload-queue', …)` bila tersedia, agar dua tab tidak mengirim dobel).
- **Background Sync (Chromium/Android):** bila setelah satu putaran masih ada item `pending` hari ini, daftarkan sync `upload-queue`. Service worker (`src/sw.ts` → `features/upload-queue/background.ts`) mengirim antrean saat koneksi kembali walau aplikasi ditutup, dengan logika yang sama (`services/queueSend.ts`) dan lock yang sama. Token dibaca dari salinan IndexedDB (`shared/lib/swAuth.ts`, dihapus saat logout/401). Perbedaan di SW: jeda backoff diabaikan (jadwal ulang oleh browser: error jaringan/server → sync dilempar gagal agar dicoba lagi); item 413 dibiarkan `pending` untuk dikompres ulang oleh halaman. Setelah selesai, SW mengirim pesan `upload-queue-synced` ke halaman yang terbuka agar `today-log` dimuat ulang. iOS Safari tidak mendukung: antrean terkirim saat aplikasi dibuka. **Selama app tampil di layar, SW melewati sync** (halaman yang mengirim, dengan progres); saat app ke latar (`visibilitychange` → hidden) dan antrean belum habis, halaman mendaftarkan sync lagi agar SW mengambil alih.
- Teks kotak berstatus antrean: offline → "Menunggu sinyal"; online dan menunggu giliran → "Antre dikirim"; online dan pernah gagal (menunggu jeda) → "Dicoba lagi sebentar".
- Saat aplikasi start, item `uploading` yang tertinggal (aplikasi ditutup di tengah) → kembalikan ke `pending`.
- Panggil `navigator.storage.persist()` sekali setelah login.

Store + hook:
- `queueStore.ts`: `list(): Promise<QueueItem[]>`, `enqueue(item)`, `update(id, patch)`, `remove(id)`, `subscribe(listener): () => void`; memberi tahu subscriber setiap perubahan.
- `useUploadQueue()` (`useSyncExternalStore`): `items`, `pendingCount`, `failedCount`, `retry(id)`, `retryAll()`, `remove(id)`, serta `progress[id]` (0–100, dari `onUploadProgress`, disimpan di memori saja).

`useSlotStates()` menggabungkan `log.photos` + antrean + draf menjadi status per kotak (prioritas: draf > antrean > server):

| Status | Tampilan (sesuai canvas) |
|---|---|
| `locked` | abu-abu, garis putus-putus, tidak bisa diketuk (belum pilih kendaraan) |
| `empty` | putih, garis putus-putus, ikon + label + "Tambah foto"; badge "Opsional" untuk BBM |
| `draft` | pratinjau lokal + garis tepi kuning `#F59E0B` + badge "Draf" + teks "Belum disimpan · ketuk untuk ganti" |
| `queued` | pratinjau lokal + label "Menunggu sinyal" (ikon jam, kuning) |
| `uploading` | pratinjau lokal + progress bar + persen |
| `failed` | pratinjau lokal + teks merah pesan error + tombol "Ulangi" |
| `sent` | foto server + centang hijau + "Terkirim". Hanya **Nota BBM** menampilkan jam: "Terkirim · HH.mm" dari `fuel_receipt_uploaded_at` |

Mengetuk kotak `empty` / `draft` / `sent` / `queued` / `failed` membuka `PhotoSourceDrawer` (Kamera / Upload dari galeri) untuk mengisi atau mengganti foto.

`features/report/types.ts`: `type SlotStatus = 'locked' | 'empty' | 'draft' | 'queued' | 'uploading' | 'failed' | 'sent'` dan `interface SlotState { field: PhotoField; status: SlotStatus; previewUrl: string | null; progress?: number; error?: string; sentAt?: string | null }`.

### C.6 Offline

- `useOnlineStatus()` dari `navigator.onLine` + event `online`/`offline`. Jangan hanya mengandalkan ini; `network` error dari axios juga dianggap offline sementara.
- Header: badge "Online" (titik hijau) atau "Offline" (badge kuning).
- Banner kuning di kartu kendaraan saat ada item antrean: offline "**N foto** menunggu sinyal", online "Mengirim **N foto**…". Ketuk → `UploadQueueDrawer`. Saat koneksi kembali (event `online` atau request pertama yang berhasil) jeda backoff diabaikan dan antrean langsung dikirim.
- `UploadQueueDrawer`: daftar item (thumbnail, label, ukuran file, status), tombol "Ulangi" per item gagal, tombol utama "Coba kirim sekarang", teks "Terakhir dicoba HH.mm · dicoba lagi otomatis".

### C.7 Cache offline data server (`shared/lib/offlineCache.ts`)

Tanpa library persist tambahan:
- Setelah `GET /vehicles`, `GET /activity-logs/today`, dan setiap `POST` sukses, simpan hasil ke idb-keyval: `cache:{driverId}:vehicles`, `cache:{driverId}:today:{dayKey}`.
- Saat start, isi `useQuery` dengan `initialData` dari cache (`initialDataUpdatedAt` dari waktu simpan) agar layar langsung tampil, lalu refetch saat online.
- Cache `today` dengan `dayKey` lama diabaikan.
- **Kendaraan hanya diambil sekali**: bila `cache:{driverId}:vehicles` sudah ada, `GET /vehicles` tidak dipanggil lagi (`staleTime`/`gcTime: Infinity`, tanpa refetch saat fokus/online). Diperbarui manual lewat "Sinkronkan kendaraan" di Akun (C.10), atau otomatis setelah logout/401 (cache dihapus).
- Logout / 401 → hapus semua key `cache:{driverId}:*`.
- TanStack Query: `networkMode: 'offlineFirst'`, `retry` hanya untuk error `network`/`server` (maks 2), `refetchOnWindowFocus: true`.

### C.8 PWA (`vite-plugin-pwa`)

- `registerType: 'prompt'`; tampilkan toast "Versi baru tersedia" + tombol "Muat ulang".
- Manifest: `name: "Fleet Driver – PB1"`, `short_name: "Fleet Driver"`, `lang: "id"`, `display: "standalone"`, `orientation: "portrait"`, `theme_color: "#C1121F"`, `background_color: "#F4F4F5"`, ikon 192/512 + maskable dari logo PB1.
- Strategi `injectManifest` dengan service worker sendiri `src/sw.ts` (dicek tipe lewat `tsconfig.sw.json`, lib WebWorker; dependensi `workbox-*` dicantumkan eksplisit). Workbox: precache app shell; `navigateFallback: '/index.html'`. **Jangan** runtime-cache request ke `/api/driver/*` (cache data API ditangani C.7, karena berisi data per driver). Foto (`/storage/*`) boleh `CacheFirst` dengan batas 60 entri / 7 hari.
- `useInstallPrompt()`: tangkap `beforeinstallprompt`, expose `canInstall` + `promptInstall()`; sembunyikan bila sudah `display-mode: standalone`. Dipakai di kartu "Pasang di HP" (Login; seluruh kartu adalah tombol yang langsung memanggil `promptInstall()`) dan menu "Pasang aplikasi di HP" di Akun (C.10). Keduanya disembunyikan bila dialog pasang tidak tersedia.

### C.9 Tanggal dan waktu (`shared/utils/datetime.ts`)

- Semua tampilan memakai `Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Pontianak' })`: tanggal header "Kamis, 26 November 2026", jam "13.28".
- `todayKeyWIB()` → `'YYYY-MM-DD'` di Asia/Pontianak.
- `nowIsoWIB()` → ISO dengan offset `+07:00` (bukan `toISOString()` UTC), untuk `takenAt` / `fuel_receipt_uploaded_at`.
- Jam HP hanya dipakai sebagai perkiraan; keputusan akhir "hari ini" tetap dari server (tangani 422-nya).

### C.10 Halaman Akun

Navigasi bawah 4 tab: Akun · Laporan · Service · Notifikasi (badge angka merah = belum dibaca, "9+" bila > 9); supervisor + Approval sebelum Notifikasi (badge = `pending_approval_count`).

- Header merah "Akun" (`components/PageHeader`, sama dengan Service & Notifikasi), lalu kartu profil: foto `driver.photo_url` atau inisial, `fullname`, `@username`, lalu badge jabatan `DriverPositionBadge` (`driver.position`; "Supervisor Driver" beraksen merah muda/merah, "Driver" abu-abu). Badge yang sama ada di header Laporan.
- Grup "Aplikasi" juga berisi "Pasang aplikasi di HP" (ikon unduh, chevron) bila `canInstall`.
- Grup "Aplikasi": Antrean unggah (badge jumlah) → `UploadQueueDrawer`; Sinkronkan kendaraan (ikon refresh berputar saat proses, kanan: jam/tanggal sinkron terakhir; ambil ulang `GET /vehicles`, simpan ke cache C.7, toast "Data kendaraan diperbarui · N kendaraan" atau pesan error); Penyimpanan offline (perkiraan ukuran dari `navigator.storage.estimate()`).
- Kartu "Notifikasi" (C.12, hanya bila server punya `public_key`): toggle "Notifikasi di HP ini" + "Kirim notifikasi uji" (toast hasil `sent`/`failed`); keterangan untuk izin diblokir dan untuk iPhone yang belum ditambahkan ke Layar Utama.
- Grup "Akun": Keluar (merah) + catatan "Foto yang belum terkirim akan tetap tersimpan di HP ini."
- Footer: logo PB1 + "CV. Putra Borneo Satu · v{versi dari package.json}".

---

### C.11 Service (`features/service`)

- **Daftar** (`/service`): hanya pengajuan milik sendiri (tanpa scope). Header merah "Service", kartu (plat, tanggal · bengkel, pill status, chip jenis, keluhan 2 baris, footer status), "Muat lagi" per 20, tombol "+ Ajukan service" di atas BottomNav.
  - Pill: Belum di-approve (kuning), Disetujui (hijau), Selesai (abu), Ditolak (merah). Chip jenis service: tint merah muda (brand).
  - Footer: pending "Belum di-approve"; approved "Disetujui oleh **{approver_name}** · {24 Nov, 09.12}"; rejected "Ditolak oleh **{rejector_name}** · {waktu}"; completed "Selesai · di-approve oleh {approver_name}".
- **Approval** (`/approval`, menu bottom nav ikon clipboard-check, hanya `service-requests:approve`): segmented tab "Perlu approve" (badge merah = `pending_approval_count`) / "Riwayat" (`?tab=riwayat`). Infinite scroll (IntersectionObserver, 20 per halaman; gagal → "Muat lagi").
  - Perlu approve: judul "{total} PENGAJUAN MENUNGGU"; kartu avatar inisial, nama, "plat · tanggal service", waktu diajukan (jam / "Kemarin" / "24 Nov"), chip, keluhan 2 baris, "{n} foto" (`photo_counts.documentation`), bengkel, footer "Lihat & approve ›". Kosong: "Tidak ada pengajuan yang menunggu".
  - Riwayat: dikelompokkan per bulan (`approved_at ?? rejected_at`), pill status, footer tanpa ikon (`text-muted-foreground`) "Approved · 24 Nov, 09.12 · selesai 19 Nov" / "Ditolak · 30 Nov, 10.00".
  - Badge bottom nav & tab = angka yang sama dari `GET /me`; `GET /me` dimuat saat app dibuka, kembali `visible`, push `service_request_submitted`, dan setelah approve/tolak (langsung dikurangi di cache lalu dicek ulang).
- **Form** (`/service/baru`, `/service/:id/ubah`): Kendaraan (pemilih yang sama dengan Laporan; awal = kendaraan terpilih hari ini), Jadwal (tanggal, jam pergi opsional, **jam pulang nonaktif** "Isi setelah kembali", tujuan bengkel opsional), Keluhan, **Foto dokumentasi** (opsional, maks 4; grid + ✕ + kotak "Tambah" yang hilang saat 4), Jenis service (checkbox dari server; gagal dimuat → pesan + "Coba lagi", form tetap bisa dikirim).
  - Ajukan: foto dipilih (kamera di dalam app / galeri, boleh beberapa), diperkecil di HP (1600 px, JPEG 0.8), dikirim **dalam** `POST /service-requests` (progres "Mengirim… 45%").
  - Ubah (pending): foto diubah langsung lewat `/photos` (tambah = upload, ✕ = DELETE), bukan lewat "Simpan perubahan".
- **Detail** (`/service/:id`): kartu status (pending "Menunggu persetujuan supervisor" / "…admin" bila pengaju supervisor driver; approved/completed "Disetujui oleh {nama}" + "{Supervisor|Admin} · tanggal · jam"; rejected "Ditolak oleh {nama}" + kotak alasan merah), "Data pengajuan" ("Diajukan oleh {nama} · jam" bila bukan pemilik, plat, driver, tanggal, jam pergi/pulang, bengkel, keluhan, jenis, "Foto dokumentasi" + "N foto"), kartu "Bukti service" ("Foto nota bengkel atau hasil pekerjaan", n/4). Ketuk foto → viewer layar penuh yang bisa digeser (scroll-snap). Tombol bar bawah sesuai hak akses (B.10): Hapus + Ubah, Tolak + Approve pengajuan, Hapus pengajuan (ditolak; tidak ada "Ajukan baru", agar tidak ambigu), Isi jam pulang & selesaikan (drawer tanggal + jam; cek lokal "sebelum jam pergi" / "masa depan"; 422 `returned_at` / `proof_photos` tampil), Unduh PDF. Kembali tanpa riwayat → `/approval` untuk supervisor yang bukan pemilik, selain itu `/service`.
- **Upload foto per pengajuan** (`useServicePhotos`): satu foto per request, berurutan, diperkecil dulu; status per kotak (Memproses / Menunggu / % progres / Gagal + "Ulangi" / Menghapus). 413 → kompres ulang lebih kecil (1280 px, 0.6) sekali. 403/404/422 → pesan + detail dimuat ulang. Hanya di memori (bukan antrean Laporan): ditutup = foto yang belum terkirim hilang.
- **Tolak** (bottom sheet): "Alasan" wajib, penghitung n/300 (`maxLength`), "Batal" + "Tolak pengajuan" (loading). Sukses: tutup, detail jadi rejected (dari respons), badge dikurangi, toast "Pengajuan ditolak". 422 `reason` di bawah textarea.
- **Unduh PDF**: diambil lewat instance axios (`responseType: "blob"`, token sama; body error Blob dibaca ulang agar `message` server tampil). Nama file dari `Content-Disposition` (cadangan `pengajuan-service-{id}.pdf`). Lalu `shareOrSaveFile()` (`shared/utils`): **di HP (Android/iOS)** menu share bila `navigator.canShare({ files })`; desktop atau tanpa dukungan share → unduh langsung `<a download>`; dibatalkan (`AbortError`) → diam; share ditolak karena aktivasi kedaluwarsa → unduh biasa. Tombol: "Menyiapkan PDF…" + nonaktif selama proses; error → toast.
- Konfirmasi: Approve & Hapus lewat drawer konfirmasi; Tolak lewat sheet alasan; Selesaikan lewat drawer isi jam pulang. ✕ foto langsung dihapus (tanpa konfirmasi).
- 403 (mis. "Pengajuan ini sudah di-approve oleh HENDRA.") → pesan apa adanya lalu detail & daftar dimuat ulang; 404 → "Kembali ke daftar".
- Tidak ada antrean offline untuk Service: aksi butuh sinyal (error jaringan → toast / foto "Gagal" + "Ulangi").

### C.12 Notifikasi & Web Push (`features/notification`, `/notifikasi`)

- **Data** dari B.11 lewat TanStack Query: daftar `['notifications', driverId]` (`useInfiniteQuery`, "Muat lagi"), badge `['notifications-unread', driverId]`, kunci `['push-public-key']`. Tidak di-cache offline (offline → state error + "Coba lagi").
- Header merah "Notifikasi" + tombol "Tandai dibaca" (`read-all`) bila `unread_count > 0`.
- Kelompok: Hari ini, Kemarin, Minggu ini (≤ 6 hari), Lebih lama (urutan server). Waktu relatif: "Baru saja", "5 menit lalu", "3 jam lalu", "2 hari lalu", lalu "24 Nov".
- Baris: kotak ikon per `type` (`service_request_submitted` kunci pas biru, `service_request_approved` centang hijau, `service_request_rejected` silang merah, lainnya lonceng abu-abu), judul tebal, `description`, latar merah muda + titik merah bila belum dibaca. State: skeleton, error + "Coba lagi", kosong "Belum ada notifikasi".
- Diketuk → `POST /notifications/{id}/read` optimistic (daftar & badge diubah dulu; gagal/404 → muat ulang) lalu buka `/service/{service_request_id}` (tanpa id: tetap di halaman).
- **Badge** (tab Notifikasi, "9+" bila > 9) dari `unread-count`: saat app dibuka, kembali `visible`, tiap 30 dtk selama terlihat, setelah push diterima, setelah tandai dibaca; respons daftar juga mengisinya. `navigator.setAppBadge`/`clearAppBadge` bila didukung.
- **Service worker** (`src/sw.ts`, satu-satunya SW): `push` → `showNotification(title, { body, tag, icon, data })` (suara sistem, tanpa ikon badge monokrom) lalu `postMessage({ type: 'push-received', payload })` ke semua tab. `notificationclick` → tutup, fokuskan tab yang ada lalu `postMessage({ type: 'navigate', path })` (router pindah tanpa reload; `setupNotificationEvents` di `App.tsx`), tanpa tab → `openWindow(path)`. Path: `/service/{id}` atau `/notifikasi` bila id null. Push dari SW tidak menandai dibaca (payload tidak membawa id notifikasi).
- `push-received` di halaman: badge dimuat ulang, daftar dipangkas ke halaman pertama lalu dimuat ulang, daftar & detail pengajuan terkait di-invalidate.
- **Langganan** (`services/pushSubscription.ts`, `usePushSubscription`): status `unsupported` (tanpa serviceWorker/PushManager/Notification, atau iPhone/iPad bukan mode standalone), `denied`, `off`, `on`. Aktifkan hanya dari toggle: `Notification.requestPermission()` (sebelum `await` lain) → `pushManager.subscribe({ userVisibleOnly: true, applicationServerKey })` (langganan dengan kunci lain di-unsubscribe dulu) → `POST /push-subscriptions` (gagal → unsubscribe lokal). Matikan: `DELETE` lalu `unsubscribe()`.
- App dibuka dalam keadaan login + izin `granted` → `getSubscription()`, bila ada kirim ulang `POST /push-subscriptions` (`usePushResync` di `MainLayout`, sekali per driver per app dibuka).
- **Logout manual**: `disablePushBeforeLogout()` (DELETE selagi token ada, maks 5 dtk, lalu `unsubscribe()`) baru `logout()`; gagal tetap logout. Logout karena 401 tidak bisa DELETE (token sudah tidak berlaku); langganan lokal dikirim ulang dengan token driver yang login berikutnya.

## D. Batasan

- Jangan ubah backend; jangan panggil endpoint selain yang ada di bagian B.
- Jangan set `Content-Type` manual untuk `FormData`; jangan kirim cookie/kredensial.
- Jangan mengandalkan jam HP untuk "hari ini" kecuali sebagai perkiraan di C.5/C.9.
- Pesan 422 server ditampilkan apa adanya.
- Aksesibilitas: `<button>`/`<a>` asli, `<label>` untuk input, `aria-label` pada tombol ikon, kontras teks ≥ 4.5:1.
- `.env.example` berisi `VITE_API_BASE_URL=http://localhost:8000/api/driver`; deklarasikan tipenya di `src/vite-env.d.ts` (`interface ImportMetaEnv { readonly VITE_API_BASE_URL: string }`).
- TypeScript `strict`, tanpa `any` (pakai `unknown` + penyempitan tipe). Alias impor `@/` sesuai konfigurasi shadcn.
