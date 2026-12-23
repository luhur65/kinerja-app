import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createDb, pegawai, users, type Database } from '@kinerja/db';
import { SESSION_COOKIE, type Role } from '@kinerja/shared';
import { sql } from 'drizzle-orm';
import { createApp } from '../src/app';
import { hashPassword } from '../src/lib/crypto';

export const hasTestDb = Boolean(process.env.DATABASE_URL_TEST);
export const ORIGIN = 'http://localhost:5173';

/** Folder unggahan sementara khusus tes (dihapus di test/setup.ts) */
export const TEST_STORAGE = mkdtempSync(join(tmpdir(), 'sifo-test-'));

let shared: { db: Database; pool: { end(): Promise<void> } } | undefined;

export function testDb(): Database {
	shared ??= createDb(process.env.DATABASE_URL_TEST);
	return shared.db;
}

const TABLES = [
	'audit_logs',
	'evaluasi',
	'kinerja',
	'pegawai',
	'sessions',
	'login_attempts',
	'users',
	'jabatan',
	'pangkat',
	'golongan',
	'wilayah_binaan'
];

export async function resetDb(): Promise<void> {
	const db = testDb();
	await db.execute(sql`SET FOREIGN_KEY_CHECKS = 0`);
	// DELETE jauh lebih cepat daripada TRUNCATE untuk tabel kecil (TRUNCATE membuat ulang tablespace)
	for (const table of TABLES) await db.execute(sql.raw(`DELETE FROM \`${table}\``));
	await db.execute(sql`SET FOREIGN_KEY_CHECKS = 1`);
}

export function makeApp(opts: { sessionTtlHours?: number } = {}) {
	return createApp({
		storageDir: TEST_STORAGE,
		db: testDb(),
		appOrigin: ORIGIN,
		trustProxy: true,
		sessionTtlHours: opts.sessionTtlHours
	});
}

export type TestApp = ReturnType<typeof makeApp>;

export async function createUser(input: {
	kode: string;
	password: string;
	role?: Role;
	mustChangePassword?: boolean;
	isActive?: boolean;
}): Promise<number> {
	const [res] = await testDb()
		.insert(users)
		.values({
			kodePegawai: input.kode,
			passwordHash: await hashPassword(input.password),
			role: input.role ?? 'pegawai',
			mustChangePassword: input.mustChangePassword ?? false,
			isActive: input.isActive ?? true
		})
		.$returningId();
	return res!.id;
}

/** Buat akun beserta data pegawainya; NIP = `nip` 18 angka. */
export async function createPegawaiUser(
	nip: string,
	role: 'pegawai' | 'pimpinan' = 'pegawai'
): Promise<{ userId: number; pegawaiId: number }> {
	const userId = await createUser({ kode: nip, password: 'pegawai-pass-1', role });
	const [p] = await testDb()
		.insert(pegawai)
		.values({ userId, nip, nama: `Pegawai ${nip.slice(-3)}`, jenisKelamin: 'L' })
		.$returningId();
	return { userId, pegawaiId: p!.id };
}

export interface CallOptions {
	method?: string;
	body?: unknown;
	cookie?: string;
	ip?: string;
}

const running = new Set<TestApp>();

/** Hentikan semua server tes (dipanggil dari afterAll di test/setup.ts). */
export async function stopAllServers(): Promise<void> {
	for (const app of running) await app.stop();
	running.clear();
}

/**
 * Kirim request lewat server HTTP sungguhan (bukan `app.handle`), agar perilaku
 * spesifik Bun.serve (mis. objek params bawaan) ikut teruji.
 */
export async function call(app: TestApp, path: string, opts: CallOptions = {}) {
	if (!app.server) {
		app.listen({ port: 0, hostname: '127.0.0.1' });
		running.add(app);
	}
	const headers: Record<string, string> = { 'x-forwarded-for': opts.ip ?? '10.0.0.1' };
	const form = opts.body instanceof FormData ? opts.body : null;
	if (opts.body !== undefined && !form) headers['content-type'] = 'application/json';
	if (opts.cookie) headers.cookie = opts.cookie;
	const res = await fetch(
		new Request(`http://127.0.0.1:${app.server!.port}/api/v1${path}`, {
			method: opts.method ?? (opts.body !== undefined ? 'POST' : 'GET'),
			headers,
			body: form ?? (opts.body !== undefined ? JSON.stringify(opts.body) : undefined)
		})
	);
	const text = await res.text();
	let json: any = null; // eslint-disable-line @typescript-eslint/no-explicit-any
	try {
		json = text ? JSON.parse(text) : null;
	} catch {
		json = text;
	}
	return { status: res.status, json, headers: res.headers };
}

/** Login dan kembalikan header cookie siap pakai. */
export async function loginAs(app: TestApp, kode: string, password: string, ip?: string) {
	const res = await call(app, '/auth/login', { body: { kodePegawai: kode, password }, ip });
	if (res.status !== 200)
		throw new Error(`login gagal (${res.status}): ${JSON.stringify(res.json)}`);
	return { cookie: sessionCookieFrom(res.headers), user: res.json.user };
}

export function sessionCookieFrom(headers: Headers): string {
	const raw = headers.getSetCookie().find((c) => c.startsWith(`${SESSION_COOKIE}=`));
	if (!raw) throw new Error('cookie sesi tidak di-set');
	return raw.split(';')[0]!;
}
