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

## Keputusan yang sudah diambil (2026-12-15)

| Topik      | Keputusan                                                                                                                                    |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Database   | MySQL 8 (Drizzle 0.45 + `mysql2`, relational query v1 `relations()`)                                                                         |
| Arsitektur | `apps/api` (Elysia 1.4, prefix `/api/v1`), `apps/web` (SvelteKit, adapter-node), `packages/db`, `packages/shared`; web ↔ api via Eden Treaty |
| UI         | Tailwind 4 + shadcn-svelte                                                                                                                   |
| Data lama  | Tidak dimigrasi; seed master data dari seeder Laravel lama + admin awal dari `.env`                                                          |
| Peran      | `admin`, `pegawai`, `pimpinan` — hanya dari `packages/shared`                                                                                |
| Login      | kode pegawai = NIP; password sementara + wajib ganti saat login pertama                                                                      |
| CSRF       | cek `Origin` di `onRequest` API + cookie `SameSite=Lax`; request tanpa Origin (server SvelteKit) diizinkan                                   |
| Error API  | `AppError` dikenali via `instanceof` di error handler global → `{ error: { code, message, fields? } }`                                       |
| Estimasi   | ±43 hari kerja (±8,5 minggu) untuk 1 developer                                                                                               |

## Progres

- [x] Fase 0 — fondasi monorepo (shared, db + migrasi + seed, api + health, web + Tailwind + shadcn, CI)
- [ ] Fase 1 — skema final & seed (sebagian besar selesai di Fase 0)
- [ ] Fase 2 — auth & RBAC (berikutnya)

## Konteks dari audit aplikasi lama

Alasan refaktor — jangan terulang (detail PRD §8): peran `pimpinan`/`pemimpin` tidak konsisten, IDOR kinerja,
stored XSS (`{!! !!}` + `nl2br`), register publik, login tanpa rate-limit & password seragam, kode login tak
terlihat, kode dibuat client dengan `fake()`, tanpa FK, validasi unique saat edit salah.

## Pertanyaan terbuka

PRD §12: peran pimpinan (lihat saja vs menyetujui), format PDF resmi, skala predikat, siapa verifikator, hosting.
