# AGENT.md — Panduan Kerja untuk Coding Agent

Dokumen ini adalah aturan kerja untuk agent AI (dan developer) yang mengerjakan **SIFO Kinerja v2**.
Spesifikasi produk ada di [PRD.md](PRD.md) — PRD adalah sumber kebenaran untuk _apa_ yang dibangun; dokumen ini mengatur _bagaimana_.

---

## 1. Stack

| Lapisan                   | Teknologi                                                                   |
| ------------------------- | --------------------------------------------------------------------------- |
| Runtime & package manager | **Bun** (workspaces)                                                        |
| Frontend                  | **SvelteKit 2 + Svelte 5 (runes)**, TypeScript                              |
| UI                        | **Tailwind CSS 4 + shadcn-svelte**, ikon `@lucide/svelte`                   |
| Backend                   | **Elysia** (Bun), validasi `t` (TypeBox)                                    |
| Klien API                 | **Eden Treaty** (`@elysiajs/eden`) — type-safe dari `App` Elysia            |
| ORM                       | **Drizzle ORM** + `drizzle-kit`, driver `mysql2`                            |
| Database                  | **MySQL 8**                                                                 |
| Hash password             | `Bun.password` (Argon2id)                                                   |
| Export                    | `pdfmake` (PDF), `exceljs` (XLSX)                                           |
| Tes                       | `bun test` (unit & integrasi API), **Playwright** (E2E)                     |
| Lint/format               | ESLint + Prettier (`prettier-plugin-svelte`, `prettier-plugin-tailwindcss`) |

## 2. Struktur Repo

```
apps/
  api/
    src/
      index.ts            # bootstrap Elysia, export type App
      plugins/            # auth (session), rbac, error-handler, rate-limit, audit
      modules/<fitur>/    # satu folder per fitur
        <fitur>.routes.ts   # definisi route + schema t.Object
        <fitur>.service.ts  # logika bisnis & query Drizzle (tanpa Elysia)
        <fitur>.test.ts
      lib/                # kode-generator, storage, pdf, xlsx, date (Asia/Jakarta)
  web/
    src/
      lib/
        api.ts            # Eden client (server: teruskan cookie)
        components/ui/    # shadcn-svelte (hasil generate, boleh diedit minimal)
        components/       # komponen aplikasi (DataTable, PageHeader, StatusBadge, ...)
      routes/
        (auth)/login/
        (app)/admin/...   # guard peran di +layout.server.ts
        (app)/pegawai/...
        (app)/pimpinan/...
    e2e/                  # Playwright
packages/
  db/
    src/schema/           # satu file per tabel, index.ts re-export
    src/seed.ts
    drizzle/              # migrasi hasil drizzle-kit (di-commit)
  shared/
    src/                  # enum ROLE, STATUS_KINERJA, PREDIKAT, konstanta, tipe
```

Fitur yang ada: `auth`, `master` (jabatan, pangkat, golongan, wilayah), `pegawai`, `kinerja`, `evaluasi`, `laporan`, `dashboard`, `audit`.

## 3. Perintah

```bash
bun install
# MySQL dev: Laragon (127.0.0.1:3306). Tidak memakai Docker.
bun run db:generate    # drizzle-kit generate (setelah ubah schema)
bun run db:migrate     # terapkan migrasi
bun run db:seed        # seed master data + admin awal
bun run db:seed:demo   # (dev) akun demo pegawai & pimpinan, password = SEED_DEMO_PASSWORD
bun run dev            # api (:3001) + web (:5173) paralel
bun run test           # bun test (DB tes: DATABASE_URL_TEST, nama wajib berakhiran _test)
bun run test:e2e       # playwright
bun run lint && bun run check   # eslint + svelte-check / tsc
```

> Jika skrip belum ada, buat di `package.json` root dengan nama-nama di atas.

## 4. Aturan Wajib (Keamanan)

Aturan ini menutup celah yang ditemukan di aplikasi Laravel lama. **Jangan dilanggar.**

1. **Scope kepemilikan.** Setiap endpoint `/me/*` WAJIB memfilter dengan `pegawaiId` dari sesi, bukan dari parameter. Data milik orang lain → **404** (bukan 403, agar tidak membocorkan keberadaan).
2. **RBAC di server.** Setiap route API memakai guard peran (`beforeHandle: requireRole('admin')`). Guard di SvelteKit hanya untuk UX, bukan pengaman.
3. **Tidak ada `{@html}`** untuk data yang berasal dari pengguna. Teks multi-baris ditampilkan dengan class `whitespace-pre-line`. Simpan teks mentah; jangan simpan HTML/`<br>`.
4. **Validasi eksplisit.** Setiap body/query/params memakai `t.Object({...})` dengan field yang diizinkan saja. Jangan pernah `db.update(...).set(body)` langsung dari input.
5. **Identitas dari server.** `pegawaiId`, `evaluatorId`, `verifiedBy`, kode (`KIN-`, `EVA-`, `JAB-`, …) dibuat/ditentukan server — tidak pernah dari input client.
6. **State machine.** Perubahan status kinerja hanya lewat `kinerja.service.transition()` yang menegakkan PRD §6.1. Transisi tidak sah → 409.
7. **Password**: hanya `Bun.password.hash/verify`. Jangan log password/token. Password sementara ditampilkan sekali saja.
8. **Sesi**: token acak 32 byte, simpan **hash SHA-256** di DB, cookie `httpOnly; Secure (prod); SameSite=Lax; Path=/`.
9. **CSRF**: request non-GET wajib lolos cek header `Origin` terhadap `APP_ORIGIN`.
10. **Rate-limit login** sesuai AUTH-04.
11. **Upload**: cek magic bytes, batas ukuran, nama file `crypto.randomUUID()`, simpan di `storage/` (bukan folder publik), sajikan lewat endpoint ber-guard.
12. **Error**: pakai error handler terpusat; respons error berbentuk `{ error: { code, message, fields? } }`. Tanpa stack trace di produksi.
13. **Rahasia**: tidak ada kredensial di kode atau commit. Gunakan `.env` (sediakan `.env.example`).
14. **Audit**: aksi di PRD AUD-01 wajib memanggil `audit.log(...)`.

## 5. Konvensi Kode

- TypeScript `strict`. Tanpa `any` (gunakan `unknown` + narrowing).
- **Penamaan**: kode & identifier dalam bahasa Inggris campur istilah domain Indonesia yang sudah baku (`kinerja`, `pegawai`, `evaluasi`, `jabatan`). Konsisten: tabel `snake_case`, kolom TS `camelCase` (Drizzle `casing: 'snake_case'`).
- Teks UI, pesan error, dan pesan validasi dalam **Bahasa Indonesia**.
- Enum peran/status/predikat **hanya** didefinisikan di `packages/shared` dan diimpor di mana-mana (mencegah bug `pimpinan`/`pemimpin` terulang).
- Service tidak bergantung pada Elysia → mudah dites. Route hanya: validasi → panggil service → bentuk respons.
- Query daftar selalu terpaginasi: query `page`, `pageSize` (maks 100), respons `{ data, meta: { page, pageSize, total } }`.
- Gunakan transaksi Drizzle untuk operasi multi-tabel (buat pegawai + user, ajukan ulang kinerja + hapus evaluasi).
- Tanggal disimpan UTC di DB, ditampilkan `Asia/Jakarta` dengan `Intl.DateTimeFormat('id-ID')`.
- Svelte 5: pakai runes (`$state`, `$derived`, `$props`), bukan store lama, kecuali perlu.
- Form: SvelteKit form actions + `use:enhance`; tampilkan error per-field dari respons API (`fields`).
- Komponen UI: gunakan shadcn-svelte terlebih dahulu sebelum membuat komponen baru. Komponen aplikasi siap pakai di `apps/web/src/lib/components/app/`: `PageHeader`, `DataTable` (+ `Pager`, state di URL: `q`, `page`, `pageSize`, filter), `FormField`, `ConfirmDialog`, `StatusBadge`, `EmptyState`, `ErrorView`.
- Daftar/tabel: state pencarian, filter, dan halaman selalu di query string (bisa dibagikan & di-refresh); form filter memakai `method="GET"`.
- Format tanggal hanya lewat `formatTanggal` / `formatTanggalWaktu` dari `@kinerja/shared` (zona Asia/Jakarta).

## 6. Alur Kerja per Tugas

1. Baca bagian PRD yang relevan (ID kebutuhan, mis. `KIN-04`).
2. Jika menyentuh skema: ubah `packages/db/src/schema` → `bun run db:generate` → periksa SQL migrasi → `db:migrate`. Jangan mengedit migrasi yang sudah di-commit; buat migrasi baru.
3. Implementasi service → route → halaman web.
4. Tulis tes:
   - Service: kasus sukses + kasus ditolak (peran salah, bukan pemilik, transisi tak sah).
   - Endpoint sensitif: tes IDOR & RBAC wajib.
   - Alur utama: E2E Playwright.
5. Jalankan `bun run lint && bun run check && bun run test` — harus hijau.
6. Commit kecil dan fokus, format Conventional Commits + ID PRD: `feat(kinerja): ajukan ulang kinerja ditolak [KIN-05]`. **Jangan** menambahkan trailer `Co-Authored-By` atau kredit AI apa pun.

## 7. Definition of Done

- [ ] Kebutuhan PRD terkait terpenuhi dan kriteria penerimaan dicek.
- [ ] Aturan §4 dipatuhi (cek ulang poin 1–6 untuk setiap endpoint baru).
- [ ] Tes ditambahkan dan seluruh tes hijau; lint & type-check bersih.
- [ ] UI responsif (cek lebar 375 px) dan teks dalam Bahasa Indonesia.
- [ ] Tidak ada `console.log` sisa, TODO tanpa issue, atau kode mati.
- [ ] Jika ada keputusan baru/menyimpang dari PRD → catat di PRD §12 atau CLAUDE.md "Keputusan".

## 8. Yang Tidak Boleh Dilakukan

- Menambah registrasi publik atau endpoint tanpa guard.
- Memakai `faker`/data acak untuk kode atau password di kode produksi (hanya di seed/test).
- Menghapus data master/pegawai secara keras jika masih direferensikan.
- Menambah dependensi besar tanpa alasan jelas di deskripsi commit/PR.
- Mengubah enum peran/status tanpa memperbarui PRD dan `packages/shared`.
- Menyalin pola dari kode Laravel lama tanpa memeriksa daftar celah di PRD §8.

## 9. Referensi Aplikasi Lama

Kode Laravel lama di repo ini (`app/`, `resources/views/`, `database/`) hanya **referensi perilaku & seed master data** (daftar jabatan, pangkat, golongan, wilayah di `database/seeders/DatabaseSeeder.php`). Jangan diporting apa adanya.
