# PRD — SIFO Kinerja v2 (Refaktor)

> Sistem Informasi Kinerja Pegawai — UPT BP3 Wilayah IX
> Versi dokumen: 1.0 · Tanggal: 2026-12-15 · Status: Draft

---

## 1. Latar Belakang

Aplikasi saat ini (Laravel 9 + Blade, MySQL `sifokinerja`) dipakai untuk mencatat kinerja harian pegawai, memverifikasinya, memberi evaluasi, dan menyusun laporan. Hasil audit kode menemukan:

- **Celah keamanan kritis**: IDOR pada data kinerja, stored XSS (`{!! !!}`), register publik aktif, login tanpa rate-limit, password default seragam.
- **Fitur rusak**: peran pimpinan tidak bisa login (`pimpinan` vs `pemimpin`), kode login pegawai tidak pernah ditampilkan, route hapus kinerja error 500, redirect `/home` 404.
- **Integritas data lemah**: tidak ada foreign key di `data_pegawais`, kode kinerja/evaluasi dibuat di view dengan `fake()` dan tidak unik.
- **Fitur belum selesai**: dashboard pimpinan, filter & export laporan, CRUD evaluasi lengkap, profil & ganti password, upload foto.

Diputuskan untuk **menulis ulang** aplikasi dengan stack modern dan menutup seluruh celah tersebut.

## 2. Tujuan & Ukuran Keberhasilan

| Tujuan        | Indikator                                                                                 |
| ------------- | ----------------------------------------------------------------------------------------- |
| Aman          | 0 temuan kritis/tinggi pada audit keamanan akhir; semua item §8 tertutup                  |
| Fitur lengkap | Semua kebutuhan fungsional (§5) lulus kriteria penerimaan (§11)                           |
| Cepat dipakai | Input satu kinerja ≤ 1 menit; halaman daftar < 1 dtk untuk 10.000 baris (dengan paginasi) |
| Terawat       | Type-safe end-to-end (Eden Treaty), coverage tes service ≥ 70%, E2E alur utama hijau      |

## 3. Ruang Lingkup

**Termasuk:** autentikasi & RBAC, master data, data pegawai & akun, kinerja harian, verifikasi, evaluasi, laporan + export, dashboard per peran, profil & ganti password.

**Tidak termasuk (v2):** migrasi data dari aplikasi lama (mulai baru, hanya seed master data), aplikasi mobile, notifikasi email/WA, SSO, multi-instansi.

## 4. Peran Pengguna

| Peran      | Deskripsi                  | Hak akses ringkas                                                         |
| ---------- | -------------------------- | ------------------------------------------------------------------------- |
| `admin`    | Staf TU / pengelola sistem | Kelola master data, pegawai & akun, verifikasi kinerja, evaluasi, laporan |
| `pegawai`  | Penyuluh / staf lapangan   | Kelola kinerja **miliknya sendiri**, lihat status & evaluasi, profil      |
| `pimpinan` | Kepala UPT                 | Dashboard rekap & laporan (read-only), lihat detail kinerja & evaluasi    |

Satu akun = satu peran. Pegawai dengan jabatan pimpinan tetap memiliki akun berperan `pimpinan`.

## 5. Kebutuhan Fungsional

### 5.1 Autentikasi (AUTH)

| ID      | Kebutuhan                                                                                                                                                                 |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AUTH-01 | Login memakai **kode pegawai** + password. Kode pegawai = **NIP** (18 digit) untuk pegawai; admin boleh kode bebas.                                                       |
| AUTH-02 | Setelah login, diarahkan ke dashboard sesuai peran.                                                                                                                       |
| AUTH-03 | Sesi berbasis cookie `httpOnly`, `Secure`, `SameSite=Lax`; token sesi disimpan sebagai hash di tabel `sessions`; masa berlaku 8 jam, diperpanjang saat aktif.             |
| AUTH-04 | Rate-limit login: maks. 5 percobaan gagal / 15 menit per kombinasi IP + kode pegawai.                                                                                     |
| AUTH-05 | Akun baru dibuat dengan password sementara acak (ditampilkan **sekali** ke admin) dan flag `mustChangePassword = true`; pengguna wajib ganti password saat login pertama. |
| AUTH-06 | Pengguna dapat mengganti password sendiri (min. 8 karakter, wajib password lama).                                                                                         |
| AUTH-07 | Admin dapat me-reset password pegawai (menghasilkan password sementara baru + `mustChangePassword`).                                                                      |
| AUTH-08 | Admin dapat menonaktifkan akun; akun nonaktif tidak bisa login dan sesinya dicabut.                                                                                       |
| AUTH-09 | Tidak ada registrasi publik.                                                                                                                                              |
| AUTH-10 | Logout mencabut sesi di server.                                                                                                                                           |

### 5.2 Master Data (MST) — admin

| ID     | Kebutuhan                                                                            |
| ------ | ------------------------------------------------------------------------------------ |
| MST-01 | CRUD **Jabatan**, **Pangkat**, **Golongan**, **Wilayah Binaan**.                     |
| MST-02 | Kode dibuat otomatis oleh server (`JAB-001`, `PKT-001`, `GOL-001`, `WIL-001`), unik. |
| MST-03 | Nama unik per entitas; validasi unik **mengabaikan record sendiri** saat edit.       |
| MST-04 | Data yang masih dipakai pegawai **tidak bisa dihapus** (pesan jelas, FK `RESTRICT`). |
| MST-05 | Daftar dengan pencarian & paginasi.                                                  |

### 5.3 Pegawai (PGW)

| ID     | Kebutuhan                                                                                                                                                                                                      |
| ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| PGW-01 | Admin CRUD data pegawai: NIP (unik, 18 digit), nama, tempat & tanggal lahir, jenis kelamin, agama, status perkawinan, alamat, no. telp, pendidikan terakhir, jabatan, pangkat, golongan, wilayah binaan, foto. |
| PGW-02 | Membuat pegawai sekaligus membuat akun (peran dipilih: pegawai/pimpinan); dalam satu transaksi.                                                                                                                |
| PGW-03 | Setelah dibuat, sistem menampilkan **kode login + password sementara** sekali (bisa disalin/dicetak).                                                                                                          |
| PGW-04 | Upload foto: JPG/PNG/WebP, maks 2 MB, nama file acak, divalidasi MIME sebenarnya.                                                                                                                              |
| PGW-05 | Hapus pegawai = **nonaktifkan** (soft delete); data kinerja historis tetap ada.                                                                                                                                |
| PGW-06 | Pencarian (nama/NIP), filter (jabatan, wilayah), paginasi.                                                                                                                                                     |
| PGW-07 | Pegawai/pimpinan dapat melihat profil sendiri dan mengubah no. telp, alamat, foto.                                                                                                                             |

### 5.4 Kinerja Harian (KIN) — pegawai

| ID     | Kebutuhan                                                                                                                                    |
| ------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| KIN-01 | Pegawai input kinerja: tanggal & waktu, deskripsi pekerjaan, hasil pekerjaan, keterangan (opsional), lampiran (opsional, PDF/gambar ≤ 5 MB). |
| KIN-02 | Kode kinerja dibuat server: `KIN-YYYYMM-NNNNNN`, unik (constraint DB).                                                                       |
| KIN-03 | Status awal `menunggu`.                                                                                                                      |
| KIN-04 | Pegawai **hanya** dapat melihat/mengubah/menghapus kinerja miliknya (cek kepemilikan di server; selain itu 404).                             |
| KIN-05 | Ubah/hapus hanya bila status `menunggu` atau `ditolak`. Mengubah kinerja `ditolak` mengembalikan status ke `menunggu` (ajukan ulang).        |
| KIN-06 | Tanggal kinerja tidak boleh di masa depan.                                                                                                   |
| KIN-07 | Daftar kinerja sendiri dengan filter bulan/tahun/status, paginasi.                                                                           |
| KIN-08 | Detail kinerja menampilkan status, catatan penolakan, dan evaluasi (jika ada).                                                               |
| KIN-09 | Teks disimpan **mentah** (tanpa HTML); baris baru ditampilkan lewat CSS `white-space: pre-line`.                                             |

### 5.5 Verifikasi (VER) — admin

| ID     | Kebutuhan                                                                                             |
| ------ | ----------------------------------------------------------------------------------------------------- |
| VER-01 | Admin melihat semua kinerja; filter pegawai, wilayah, status, rentang tanggal; paginasi.              |
| VER-02 | Admin **menerima** atau **menolak** kinerja berstatus `menunggu`. Penolakan wajib menyertakan alasan. |
| VER-03 | Transisi status mengikuti state machine §6.1; transisi lain ditolak server (409).                     |
| VER-04 | Dicatat siapa & kapan memverifikasi (`verifiedBy`, `verifiedAt`).                                     |

### 5.6 Evaluasi (EVA) — admin

| ID     | Kebutuhan                                                                                                         |
| ------ | ----------------------------------------------------------------------------------------------------------------- |
| EVA-01 | Admin membuat evaluasi untuk kinerja berstatus `diterima` atau `ditolak`; **maksimal satu** per kinerja (unique). |
| EVA-02 | Field: nilai/predikat (`sangat_baik`, `baik`, `cukup`, `kurang`), hasil evaluasi (teks), keterangan, tanggal.     |
| EVA-03 | Kode evaluasi dari server: `EVA-YYYYMM-NNNNNN`.                                                                   |
| EVA-04 | Admin dapat melihat, mengubah, dan menghapus evaluasi.                                                            |
| EVA-05 | Pegawai melihat evaluasi atas kinerjanya (read-only).                                                             |
| EVA-06 | `pegawaiId` & `kinerjaId` diambil dari kinerja di server, **bukan** dari input client.                            |

### 5.7 Laporan (LAP) — admin & pimpinan

| ID     | Kebutuhan                                                                                  |
| ------ | ------------------------------------------------------------------------------------------ |
| LAP-01 | Laporan kinerja dengan filter: pegawai, wilayah binaan, bulan, tahun, status.              |
| LAP-02 | Rekap per pegawai: jumlah kinerja, diterima, ditolak, menunggu, sebaran predikat evaluasi. |
| LAP-03 | Export **PDF** (kop instansi, siap cetak) dan **Excel (.xlsx)** sesuai filter aktif.       |
| LAP-04 | Pegawai dapat mengunduh laporan kinerjanya sendiri per bulan (PDF).                        |

### 5.8 Dashboard (DSB)

| ID     | Kebutuhan                                                                                                       |
| ------ | --------------------------------------------------------------------------------------------------------------- |
| DSB-01 | Admin: jumlah pegawai aktif, kinerja menunggu verifikasi, kinerja bulan ini, kinerja belum dievaluasi.          |
| DSB-02 | Pegawai: ringkasan kinerja bulan ini per status, 5 kinerja terakhir, evaluasi terbaru.                          |
| DSB-03 | Pimpinan: grafik tren kinerja 12 bulan, rekap per wilayah, peringkat keaktifan pegawai, akses cepat ke laporan. |

### 5.9 Audit (AUD)

| ID     | Kebutuhan                                                                                                                     |
| ------ | ----------------------------------------------------------------------------------------------------------------------------- |
| AUD-01 | Catat aksi penting (login, gagal login, buat/ubah/hapus pegawai, verifikasi, evaluasi, reset password) ke tabel `audit_logs`. |
| AUD-02 | Admin dapat melihat log audit (read-only, filter & paginasi).                                                                 |

## 6. Aturan Bisnis

### 6.1 State machine status kinerja

```
            pegawai buat
                 │
                 ▼
           ┌──────────┐   admin terima   ┌──────────┐
           │ menunggu │ ───────────────► │ diterima │ (final, terkunci)
           └──────────┘                  └──────────┘
             ▲      │  admin tolak (+alasan)
 pegawai ubah│      ▼
  & ajukan   │  ┌─────────┐
  ulang      └──│ ditolak │
                └─────────┘
```

- Evaluasi hanya untuk `diterima` / `ditolak`.
- Kinerja `diterima` tidak bisa diubah/dihapus siapa pun kecuali admin menghapus (tercatat di audit).
- Saat kinerja `ditolak` diajukan ulang, evaluasi lama (jika ada) dihapus.

### 6.2 Alur utama

```
Admin ── buat pegawai+akun ──► kode login + password sementara
                                     │
Pegawai ── login pertama ── ganti password ── input kinerja (menunggu)
                                                    │
Admin ── verifikasi ──► diterima / ditolak(+alasan) ┤
                                                    │
Admin ── evaluasi (predikat + catatan) ◄────────────┘
                                                    │
Pimpinan ── dashboard & laporan ◄───────────────────┘ ── export PDF/Excel
```

## 7. Model Data (MySQL, Drizzle)

| Tabel                              | Kolom utama                                                                                                                                                                                                                                                  | Catatan                              |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------ |
| `users`                            | id, kodePegawai (unique), passwordHash, role enum(admin,pegawai,pimpinan), isActive, mustChangePassword, lastLoginAt, timestamps                                                                                                                             |                                      |
| `sessions`                         | id (hash token), userId FK, expiresAt, ip, userAgent                                                                                                                                                                                                         | cascade saat user dihapus            |
| `pegawai`                          | id, userId FK unique, nip (unique, char 18), nama, tempatLahir, tanggalLahir, jenisKelamin enum, agama, statusPerkawinan, alamat, noTelp, pendidikanTerakhir, fotoPath, jabatanId FK, pangkatId FK, golonganId FK, wilayahBinaanId FK, deletedAt, timestamps | FK master `RESTRICT`                 |
| `jabatan` / `pangkat` / `golongan` | id, kode (unique), nama (unique), timestamps                                                                                                                                                                                                                 |                                      |
| `wilayah_binaan`                   | id, kode (unique), nama (unique), kecamatan, kabupaten, kodePos, timestamps                                                                                                                                                                                  |                                      |
| `kinerja`                          | id, kode (unique), pegawaiId FK, tanggal (datetime), deskripsiPekerjaan, hasilPekerjaan, keterangan, lampiranPath, status enum(menunggu,diterima,ditolak), alasanPenolakan, verifiedBy FK users, verifiedAt, timestamps                                      | index (pegawaiId, tanggal), (status) |
| `evaluasi`                         | id, kode (unique), kinerjaId FK **unique**, evaluatorId FK users, tanggal, predikat enum, hasilEvaluasi, keterangan, timestamps                                                                                                                              | cascade saat kinerja dihapus         |
| `audit_logs`                       | id, userId, action, entity, entityId, meta JSON, ip, createdAt                                                                                                                                                                                               |                                      |
| `login_attempts`                   | key, count, resetAt                                                                                                                                                                                                                                          | atau di memori/Redis                 |

Tabel lama `laporan_kinerjas` **dihapus** — laporan dihitung dari `kinerja` + `evaluasi`.

## 8. Kebutuhan Non-Fungsional & Penutupan Celah

| Kode   | Celah di versi lama                         | Penanganan di v2                                                                      |
| ------ | ------------------------------------------- | ------------------------------------------------------------------------------------- |
| SEC-01 | Peran `pimpinan`/`pemimpin` tidak konsisten | Enum peran tunggal di `packages/shared`, dipakai API & web                            |
| SEC-02 | IDOR kinerja (tanpa cek pemilik)            | Setiap query pegawai di-scope `pegawaiId = session.pegawaiId`; tes otomatis IDOR      |
| SEC-03 | Stored XSS `{!! !!}`                        | Svelte escape default; **dilarang** `{@html}` untuk data pengguna; simpan teks mentah |
| SEC-04 | Register publik                             | Tidak ada endpoint register                                                           |
| SEC-05 | Login tanpa rate-limit, password seragam    | AUTH-04, AUTH-05, hash Argon2id (`Bun.password`)                                      |
| SEC-06 | Kode login tak terlihat                     | PGW-03, kode = NIP                                                                    |
| SEC-07 | Route ke method tak ada                     | Kontrak API type-safe (Eden), tes integrasi tiap endpoint                             |
| SEC-08 | Kode dibuat client (`fake()` di view)       | Kode dibuat server + unique constraint                                                |
| SEC-09 | Mass-assignment & tanpa validasi update     | Skema validasi TypeBox (`t.Object`) eksplisit per endpoint                            |
| SEC-10 | Tanpa FK, data menggantung                  | FK di semua relasi, `RESTRICT` untuk master                                           |
| SEC-11 | Status bisa diubah bebas                    | State machine §6.1 di service layer                                                   |
| SEC-12 | CSRF                                        | Cookie `SameSite=Lax` + cek header `Origin` untuk method non-GET                      |
| SEC-13 | Debug di produksi                           | Error handler terpusat; stack trace tidak pernah dikirim ke client di produksi        |
| SEC-14 | Upload tidak aman                           | Validasi MIME via magic bytes, batas ukuran, nama acak, di luar web root              |

Lainnya:

- **Kinerja**: semua daftar terpaginasi di server; hindari N+1 (pakai relational query Drizzle).
- **Aksesibilitas**: kontras AA, form berlabel, navigasi keyboard.
- **Responsif**: dapat dipakai di ponsel (pegawai lapangan input dari HP).
- **Bahasa**: UI Bahasa Indonesia; format tanggal `id-ID`, zona waktu `Asia/Jakarta`.
- **Backup**: dump MySQL harian, retensi 14 hari.

## 9. Arsitektur Teknis

```
kinerja-v2/ (Bun workspaces)
├── apps/
│   ├── web/        SvelteKit 2 + Svelte 5 + Tailwind 4 + shadcn-svelte
│   └── api/        Elysia (Bun) — REST /api/v1, auth, RBAC, export
├── packages/
│   ├── db/         Drizzle schema, migrasi, seed (mysql2)
│   └── shared/     Enum peran/status, konstanta, tipe bersama
└── (tanpa Docker) Dev: MySQL Laragon · Prod: PM2/systemd + reverse proxy (Caddy/Nginx)
```

- **Komunikasi**: web → api via **Eden Treaty** (tipe dari `App` Elysia). Di produksi satu origin: Caddy meneruskan `/api/*` ke Elysia, sisanya ke SvelteKit (cookie sesi berlaku untuk keduanya).
- **Load data**: SvelteKit `+page.server.ts` memanggil API dengan meneruskan cookie; form memakai form actions → API.
- **Export**: Stimulsoft Reports.JS (template `.mrt`) di browser untuk pratinjau, cetak, PDF, dan Excel; data dari API.
- **Penyimpanan file**: disk lokal `storage/` (di luar publik), disajikan lewat endpoint API yang memeriksa hak akses.

### Ringkasan endpoint API (`/api/v1`)

| Grup              | Endpoint                                                                                                                                                       |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| auth              | `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `POST /auth/change-password`                                                                          |
| akun (admin)      | `POST /users/:id/reset-password`, `PATCH /users/:id/status` `{isActive}` — dipakai juga oleh halaman pegawai (AUTH-07/08)                                      |
| master            | `GET/POST /master/:entity`, `GET/PATCH/DELETE /master/:entity/:id` (`entity`: `jabatan`, `pangkat`, `golongan`, `wilayah`)                                     |
| pegawai           | `GET/POST /pegawai`, `GET /pegawai/opsi`, `GET/PATCH /pegawai/:id`, `GET/POST /pegawai/:id/foto`; nonaktif lewat `PATCH /users/:id/status`                     |
| profil            | `GET/PATCH /me/profil`, `POST /me/foto`                                                                                                                        |
| kinerja (pegawai) | `GET/POST /me/kinerja`, `GET/PATCH/DELETE /me/kinerja/:kode`, `GET/POST/DELETE /me/kinerja/:kode/lampiran`                                                     |
| kinerja (admin)   | `GET /kinerja`, `GET/DELETE /kinerja/:kode`, `GET /kinerja/:kode/lampiran`, `POST /kinerja/:kode/verifikasi` `{status, alasan, versi}`                         |
| evaluasi          | `GET /evaluasi`, `POST/PATCH/DELETE /kinerja/:kode/evaluasi` (detail evaluasi ikut di `GET /kinerja/:kode`)                                                    |
| laporan           | `GET /laporan`, `GET /laporan/opsi`, `GET /laporan/rekap`, `GET /laporan/cetak` (data cetak), `GET /me/laporan`; PDF & Excel dibuat di browser oleh Stimulsoft |
| dashboard         | `GET /dashboard` (isi menyesuaikan peran)                                                                                                                      |
| audit             | `GET /audit`                                                                                                                                                   |

## 10. Rencana & Estimasi

Asumsi: 1 developer full-stack; tanpa migrasi data lama.

| Fase | Isi                                                      | Hari                               |
| ---- | -------------------------------------------------------- | ---------------------------------- |
| 0    | Fondasi monorepo, tooling, CI, koneksi MySQL (Laragon)   | 2                                  |
| 1    | Skema Drizzle, migrasi, seed master                      | 2                                  |
| 2    | Auth, sesi, RBAC, rate-limit, ganti/reset password       | 3                                  |
| 3    | UI dasar (layout, sidebar per peran, tabel, form, toast) | 4                                  |
| 4    | Master data                                              | 2                                  |
| 5    | Pegawai + akun + foto + profil                           | 3                                  |
| 6    | Kinerja pegawai                                          | 3                                  |
| 7    | Verifikasi & evaluasi                                    | 3                                  |
| 8    | Laporan + export PDF/Excel                               | 4                                  |
| 9    | Dashboard admin/pegawai/pimpinan + audit log             | 3                                  |
| 10   | Testing (unit, integrasi, E2E) & hardening               | 4                                  |
| 11   | Deploy, dokumentasi, UAT                                 | 3                                  |
|      | **Subtotal**                                             | **36**                             |
|      | Buffer 20%                                               | +7                                 |
|      | **Total**                                                | **≈ 43 hari kerja (± 8,5 minggu)** |

**Milestone:**

- **M1 (minggu 2)**: login + RBAC + master data berjalan.
- **M2 (minggu 5)**: alur inti kinerja → verifikasi → evaluasi selesai (MVP).
- **M3 (minggu 7)**: laporan, export, dashboard.
- **M4 (minggu 8–9)**: tes lengkap, UAT, rilis.

## 11. Kriteria Penerimaan (ringkas)

- [ ] Pegawai A mendapat 404 saat membuka/mengubah kinerja pegawai B (tes E2E & integrasi).
- [ ] Input `<script>alert(1)</script>` di kinerja tampil sebagai teks di semua halaman.
- [ ] Login gagal ke-6 dalam 15 menit ditolak (429).
- [ ] Akun pimpinan dapat login dan melihat dashboard & laporan, tetapi tidak dapat memverifikasi/mengubah data.
- [ ] Admin membuat pegawai → kode login & password sementara tampil → pegawai login → dipaksa ganti password.
- [ ] Kinerja `diterima` tidak bisa diubah pegawai (UI tidak menampilkan tombol; API 409).
- [ ] Master data yang dipakai pegawai tidak bisa dihapus (pesan jelas).
- [ ] Export PDF & Excel sesuai filter dan dapat dibuka di Excel/LibreOffice.
- [ ] Edit master data tanpa mengubah nama berhasil disimpan.
- [ ] Semua tes CI hijau; tidak ada `{@html}` berisi data pengguna (cek lint).

## 12. Pertanyaan Terbuka

1. Apakah pimpinan juga ikut **menyetujui** kinerja/evaluasi, atau hanya melihat? (asumsi v2: hanya melihat)
2. Format resmi laporan PDF (kop, tanda tangan, periode) — perlu contoh dokumen dari instansi.
3. Skala predikat evaluasi — apakah mengikuti SKP/e-Kinerja BKN (mis. "Di atas ekspektasi / Sesuai / Di bawah")?
4. Apakah satu pegawai bisa input banyak kinerja per hari? (asumsi: ya)
5. Apakah verifikasi dilakukan admin atau atasan langsung per wilayah? (asumsi: admin)
6. Lokasi hosting (server kantor / VPS) dan domain.
