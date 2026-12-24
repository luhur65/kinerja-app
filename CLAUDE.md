# CLAUDE.md

Proyek: **SIFO Kinerja v2** — sistem kinerja pegawai UPT BP3 Wilayah IX.
Penulisan ulang dari aplikasi Laravel 9 lama (`G:\laravel-project\kinerja-app`, hanya referensi) ke
**SvelteKit + Elysia + Drizzle (MySQL)** dalam monorepo **Bun**.

- Spesifikasi produk: @PRD.md
- Aturan kerja, struktur, perintah, konvensi: @AGENT.md

Komunikasi dengan user dalam **Bahasa Indonesia**.

## Aturan repo

- Remote: `origin` → https://github.com/luhur65/kinerja-app.git, branch `main`.
- Commit: Conventional Commits + ID PRD. **Jangan** menambahkan `Co-Authored-By: Claude` atau kredit AI apa pun.
- Commit/push hanya bila user meminta.
- **Tidak memakai Docker** (jangan memasang Docker atau membuat file Docker).

## Lingkungan dev

- Windows; Bun 1.4 (dipasang via `npm i -g bun`); Node 24.
- MySQL 8.0.30 dari **Laragon** di `127.0.0.1:3306`, user `root` tanpa password, database `sifokinerja_v2`
  (dibuat otomatis oleh `bun run db:migrate`).
- Semua skrip membaca `.env` di root (`--env-file=../../.env`).
- Bun memakai _isolated install_: setiap workspace harus mendeklarasikan sendiri dependensi yang ia impor
  (mis. `apps/api` perlu `drizzle-orm` sendiri).
- TypeScript **6.x** di semua workspace (TS 7 belum didukung svelte-check/typescript-eslint).
- **SvelteKit 3** (Vite 8, adapter-node, tanpa `svelte.config.js` — konfigurasi di `vite.config.ts`):
  - Env didefinisikan di `apps/web/src/env.ts` (`defineEnvVars`) lalu diimpor dari `$app/env/private` / `$app/env/public` (bukan `$env/...`).
  - Alias `#lib` (package.json `imports`) wajib path file lengkap: `#lib/server/api.js`, `#lib/components/ui/card/index.js`.
  - shadcn-svelte preset `nova`, komponen di `src/lib/components/ui` (dikecualikan dari ESLint/Prettier).
- `bun run dev` memakai `--parallel` (jangan `--filter` untuk dev: urutan topologis membuat web menunggu api).
- Dev: Vite mem-proxy `/api` → `http://localhost:3001`. `bun --watch` di api tidak memantau `packages/*` → restart manual bila skema/shared berubah.

## Gotcha teknis (wajib dibaca)

- **Jangan pakai `t.Numeric` untuk `params` Elysia**: di server Bun sungguhan menyebabkan 500
  (`Object.defineProperty` pada objek params bawaan Bun). Pakai `idParams` + `toId()` dari `apps/api/src/lib/schema.ts`.
- **Jangan pakai `t.Optional(t.UnionEnum(...))` untuk query**: Elysia mengisi default = anggota enum pertama bila parameter tidak dikirim (filter diam-diam aktif). Pakai `t.Optional(t.String())` + validasi manual (contoh: `isAuditAction` di `audit.routes.ts`).
- Koneksi DB memaksa `SET time_zone = '+00:00'` (`packages/db/src/client.ts`); MySQL Laragon berzona WIB sehingga `NOW()` meleset 7 jam tanpa ini. Ada tes regresi `apps/api/src/lib/timezone.test.ts`.
- `PUBLIC_KEY_RETRIEVAL_NOT_ALLOWED` muncul bila user MySQL ber-password dan koneksi tanpa TLS (Laragon root tanpa password tidak terkena). Tambahkan `?allowPublicKeyRetrieval=true` di URL hanya untuk MySQL di mesin yang sama; selain itu pakai TLS.
- Paginasi API: `pageQuery` + `toPage()` (`apps/api/src/lib/pagination.ts`), respons `{ data, meta }`; pencarian LIKE wajib lewat `containsPattern()` (escape `%`/`_`).
- Error unique/foreign key MySQL dikenali lewat `isDuplicate(error, kolom)` / `isReferenced(error)` (`apps/api/src/lib/db-error.ts`), lalu diubah menjadi 409.
- Aktif/nonaktif pegawai hanya lewat `PATCH /users/:id/status`: `users.isActive` dan `pegawai.deletedAt` selalu berubah bersama.
- Isian form pegawai dikirim sebagai teks lengkap (`PEGAWAI_FIELDS`), divalidasi di `pegawai.input.ts`; field yang tidak dikirim → 422, bukan dikosongkan.
- Unggahan: `apps/api/src/lib/file-storage.ts` (`createFotoStorage`, `createLampiranStorage`): cek isi berkas, nama acak, `STORAGE_DIR` di luar folder publik, disajikan lewat endpoint ber-guard. Produksi: set `BODY_SIZE_LIMIT=8M` untuk adapter-node (default 512K) dan ikutkan `storage/` dalam backup.
- Kinerja milik sendiri hanya lewat `my-kinerja.service.ts`: setiap query memakai `owned(owner, kode)`. Kinerja semua pegawai (admin) lewat `kinerja.service.ts`. Perubahan status & evaluasi wajib mengunci baris **kinerja** dulu (`lockKinerja` / `lockEditable`). Jangan `for update` pada `evaluasi`: mengunci baris yang belum ada memicu gap lock & deadlock.
- Verifikasi mengirim balik `versi` (sidik isi kinerja) dari halaman detail; bila pegawai mengubah isi setelah admin membukanya → 409, bukan menyetujui isi yang belum dibaca.
- Kode `KIN-YYYYMM-NNNNNN` & `EVA-YYYYMM-NNNNNN`: bulan pembuatan (WIB) + ID baris, jadi nomornya tidak berurutan per bulan.
- Tanggal & jam dari form selalu WIB: `fromWib` / `toWib` / `wibRange` di `@kinerja/shared`.
- Teks dan berkas dikirim terpisah (JSON lalu multipart), jangan digabung: parser multipart Elysia mengubah teks berbentuk JSON sah (mis. `[1, 2]`) menjadi objek sehingga ditolak 422.
- Password sementara dikembalikan langsung dari form action (tanpa redirect) agar tidak masuk URL, cookie, atau log.
- Tes API berjalan lewat **server HTTP sungguhan** (`test/helpers.ts` → `listen(0)` + `fetch`), bukan `app.handle()`.
- Tes memakai database `DATABASE_URL_TEST` (wajib berakhiran `_test`), dibersihkan dengan `DELETE` (bukan `TRUNCATE`, lambat di Windows).
- `hashPassword` memakai parameter Argon2id ringan **hanya** saat `NODE_ENV=test`.
- Proteksi route: macro Elysia `{ auth: true }` / `{ auth: { roles: [...], allowPasswordChange } }` → handler menerima `user`, `sessionId`, `meta` (ip, userAgent).
- Web: load function memakai `unwrap(await api(event).x.get(...), event.url)` (`#lib/server/load.js`) — 401 → login, error lain → halaman error. Pesan sukses setelah redirect: `setFlash(cookies, type, pesan)` (`#lib/server/flash.js`) → toast otomatis.
- Komponen aplikasi ada di `#lib/components/app/` (tipe `Column<T>` di `data-table.ts`, bukan di file .svelte, agar ESLint bisa membacanya). Menu sidebar: tambah item di `NAV` (`#lib/nav.ts`), set `ready: true` saat halaman jadi.
- Laporan memakai **Stimulsoft Reports.JS 2021.3.6** (npm `stimulsoft-reports-js`, versi dikunci, berlisensi komersial). Kunci ada di `.env` `STIMULSOFT_LICENSE_KEY` (isi `license.key`), dikirim hanya ke pengguna yang sudah login; tanpa kunci viewer menampilkan "Your trial has expired". Repo ini publik: **jangan commit kunci atau berkas library**.
- Template laporan: `apps/web/src/lib/laporan/*.mrt` (bisa diedit di Stimulsoft Designer), sumber data `Info` (kop, satu baris) dan `Kinerja`/`Rekap`, disusun di `#lib/server/laporan.js`. Semua nilai dikirim sebagai data, jangan dirangkai ke ekspresi `{...}`.
- Render laporan di Node menghasilkan huruf bertumpuk (tidak ada pengukur font); nilai tampilannya hanya di browser.
- Cetak dibatasi `LAPORAN_MAX_BARIS`; lebih dari itu 422, tidak pernah dipotong diam-diam.
- Dashboard pimpinan memakai `rekapLaporan()` yang sama dengan halaman laporan agar angkanya konsisten; "keaktifan" = jumlah kinerja **diterima** bulan berjalan, lalu total. Bulan selalu dihitung menurut tanggal pekerjaan dalam WIB.
- Grafik dibuat dengan HTML/CSS biasa (`tren-chart.svelte`), warna `--chart-1`; tanpa library grafik.
- Akun dev: `admin.demo` (tidak wajib ganti password) + demo pegawai/pimpinan, password `SEED_DEMO_PASSWORD`.
- Klien Eden wajib `parseDate: false` (sudah di `api(event)`): bawaannya mengubah teks `YYYY-MM-DD` menjadi `Date`, sehingga input tanggal kosong dan tersimpan kosong.
- Web memanggil API dari server dengan `api(event)` (`#lib/server/api.js`): meneruskan cookie sesi, X-Forwarded-For, user agent. Login: token dari Set-Cookie API disalin ke cookie web (`setSessionCookie`).
- User sering menjalankan `bun run dev` sendiri (port 5173/3001). Jangan jalankan dev kedua — Vite menolak (`vite:command-lock`). Cek port dulu; jangan matikan proses milik user.

## Keputusan yang sudah diambil (2026-12-15)

| Topik       | Keputusan                                                                                                                                             |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Database    | MySQL 8 (Drizzle 0.45 + `mysql2`, relational query v1 `relations()`)                                                                                  |
| Arsitektur  | `apps/api` (Elysia 1.4, prefix `/api/v1`), `apps/web` (SvelteKit, adapter-node), `packages/db`, `packages/shared`; web ↔ api via Eden Treaty          |
| UI          | Tailwind 4 + shadcn-svelte                                                                                                                            |
| Data lama   | Tidak dimigrasi; seed master data dari seeder Laravel lama + admin awal dari `.env`                                                                   |
| Peran       | `admin`, `pegawai`, `pimpinan` — hanya dari `packages/shared`                                                                                         |
| Login       | kode pegawai = NIP; password sementara + wajib ganti saat login pertama                                                                               |
| CSRF        | cek `Origin` di `onRequest` API + cookie `SameSite=Lax`; request tanpa Origin (server SvelteKit) diizinkan                                            |
| Error API   | `AppError` dikenali via `instanceof` di error handler global → `{ error: { code, message, fields? } }`                                                |
| Sesi        | Cookie `sifo_sid` tanpa Expires (session cookie); TTL 8 jam ditegakkan server, diperpanjang bila sisa < separuh                                       |
| Rate-limit  | 5 gagal / 15 menit per IP+kode (AUTH-04) + 20 gagal / 15 menit per kode lintas IP; tabel `login_attempts`                                             |
| Master data | Satu modul generik `/master/:entity` (jabatan, pangkat, golongan, wilayah), konfigurasi di `packages/shared/src/master.ts`; kode = nomor terbesar + 1 |
| Template    | Kerangka generik diekstrak ke `G:\svelte-elysia-drizzle-template` (tanpa domain kinerja)                                                              |
| Akun admin  | Endpoint `/users/:id/reset-password` & `/users/:id/status` (bukan di `/pegawai`)                                                                      |
| Laporan     | Stimulsoft Reports.JS 2021.3.6 di browser (menggantikan pdfmake/exceljs); lisensi milik user/kantor (dikonfirmasi 2026-12-24)                         |
| CI          | MySQL bawaan runner Ubuntu (tanpa Docker) untuk tes integrasi                                                                                         |
| Estimasi    | ±43 hari kerja (±8,5 minggu) untuk 1 developer                                                                                                        |

## Progres

- [x] Fase 0 — fondasi monorepo (shared, db + migrasi + seed, api + health, web + Tailwind + shadcn, CI)
- [x] Fase 1 — skema & seed (tercakup di Fase 0)
- [x] Fase 2 — auth, sesi, RBAC, rate-limit, ganti/reset password, aktif/nonaktif akun, audit; web: login, guard peran, ganti password, logout
- [x] Fase 3 — UI dasar: sidebar per peran (`#lib/nav.ts`), header + breadcrumb + menu user, DataTable/Pager berbasis URL, PageHeader, FormField, ConfirmDialog, StatusBadge, EmptyState, flash toast, halaman error; contoh nyata: Log Audit (AUD-02)
- [x] Fase 4 — master data: API generik `/master/:entity` + halaman CRUD `/admin/master/[entity]` (kode otomatis, proteksi hapus bila dipakai, audit)
- [x] Fase 5 — pegawai + akun (`/admin/pegawai`), kredensial sekali tampil, foto, reset password, aktif/nonaktif, profil sendiri (`/profil`)
- [x] Fase 6 — kinerja pegawai (`/pegawai/kinerja`): input, riwayat, detail, ubah/hapus, ajukan ulang, lampiran
- [x] Fase 7 — verifikasi & evaluasi oleh admin (`/admin/kinerja`, `/admin/evaluasi`)
- [ ] Fase 8 — laporan (`/laporan`, `/laporan/rekap`, `/laporan/cetak`, `/pegawai/laporan`) dengan Stimulsoft: kode selesai, uji PDF/Excel menunggu kunci lisensi di `.env`
- [x] Fase 9 — dashboard admin, pegawai, pimpinan (`GET /dashboard`, isi menurut peran di sesi); log audit sudah ada sejak Fase 3
- [ ] Fase 10 — tes E2E Playwright & hardening — berikutnya

## Konteks dari audit aplikasi lama

Alasan refaktor — jangan terulang (detail PRD §8): peran `pimpinan`/`pemimpin` tidak konsisten, IDOR kinerja,
stored XSS (`{!! !!}` + `nl2br`), register publik, login tanpa rate-limit & password seragam, kode login tak
terlihat, kode dibuat client dengan `fake()`, tanpa FK, validasi unique saat edit salah.

## Pertanyaan terbuka

PRD §12: peran pimpinan (lihat saja vs menyetujui), format PDF resmi, skala predikat, siapa verifikator, hosting.
