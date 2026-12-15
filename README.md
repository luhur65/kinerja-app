# SIFO Kinerja v2

Sistem Informasi Kinerja Pegawai — UPT BP3 Wilayah IX.
Monorepo **Bun**: SvelteKit (web) + Elysia (API) + Drizzle (MySQL).

- Spesifikasi: [PRD.md](PRD.md)
- Panduan kerja & konvensi: [AGENT.md](AGENT.md)

## Prasyarat

- [Bun](https://bun.sh) ≥ 1.4
- MySQL 8 (dev: Laragon, `127.0.0.1:3306`)

## Memulai

```bash
bun install
cp .env.example .env        # sesuaikan DATABASE_URL & SEED_ADMIN_PASSWORD
bun run db:migrate          # membuat database + tabel
bun run db:seed             # master data + akun admin awal
bun run dev                 # API :3001 + Web :5173
```

Buka http://localhost:5173 — halaman awal menampilkan status koneksi API & database.

## Struktur

```
apps/api        Elysia — REST /api/v1
apps/web        SvelteKit 3 + Tailwind 4 + shadcn-svelte
packages/db     Skema Drizzle, migrasi, seed
packages/shared Enum peran/status, state machine kinerja, konstanta
```

## Perintah

| Perintah                                       | Fungsi                                            |
| ---------------------------------------------- | ------------------------------------------------- |
| `bun run dev`                                  | Jalankan API & web                                |
| `bun run check`                                | Type-check semua workspace                        |
| `bun run lint` / `bun run format`              | Prettier + ESLint                                 |
| `bun run test`                                 | Unit & integrasi (bun test)                       |
| `bun run test:e2e`                             | E2E Playwright (`bunx playwright install` sekali) |
| `bun run db:generate`                          | Buat migrasi dari perubahan skema                 |
| `bun run db:migrate` / `db:seed` / `db:studio` | Kelola database                                   |
