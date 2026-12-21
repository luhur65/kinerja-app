import { auditLogs, sessions, users } from '@kinerja/db';
import { SESSION_COOKIE } from '@kinerja/shared';
import { beforeEach, describe, expect, test } from 'bun:test';
import { eq } from 'drizzle-orm';
import {
	call,
	createUser,
	hasTestDb,
	loginAs,
	makeApp,
	resetDb,
	sessionCookieFrom,
	testDb
} from '../../../test/helpers';

describe.skipIf(!hasTestDb)('auth', () => {
	beforeEach(resetDb);

	describe('login', () => {
		test('berhasil: set cookie httpOnly + SameSite=Lax, /auth/me mengembalikan user', async () => {
			const app = makeApp();
			await createUser({ kode: '198001012005011001', password: 'rahasia-123', role: 'pegawai' });

			const res = await call(app, '/auth/login', {
				body: { kodePegawai: '198001012005011001', password: 'rahasia-123' }
			});
			expect(res.status).toBe(200);
			expect(res.json.user).toMatchObject({ kodePegawai: '198001012005011001', role: 'pegawai' });

			const setCookie = res.headers.getSetCookie().find((c) => c.startsWith(SESSION_COOKIE));
			expect(setCookie).toBeDefined();
			expect(setCookie!.toLowerCase()).toContain('httponly');
			expect(setCookie!.toLowerCase()).toContain('samesite=lax');

			const me = await call(app, '/auth/me', { cookie: sessionCookieFrom(res.headers) });
			expect(me.status).toBe(200);
			expect(me.json.user.kodePegawai).toBe('198001012005011001');
			expect(me.json.user).not.toHaveProperty('passwordHash');
		});

		test('token disimpan sebagai hash, bukan token mentah', async () => {
			const app = makeApp();
			await createUser({ kode: 'admin', password: 'rahasia-123', role: 'admin' });
			const { cookie } = await loginAs(app, 'admin', 'rahasia-123');
			const token = cookie.split('=')[1]!;
			const rows = await testDb().select().from(sessions);
			expect(rows).toHaveLength(1);
			expect(rows[0]!.id).not.toBe(token);
			expect(rows[0]!.id).toMatch(/^[0-9a-f]{64}$/);
		});

		test('password salah & kode tak dikenal → 401 dengan pesan yang sama (tanpa enumerasi)', async () => {
			const app = makeApp();
			await createUser({ kode: 'budi', password: 'rahasia-123' });

			const wrong = await call(app, '/auth/login', {
				body: { kodePegawai: 'budi', password: 'salah-salah' }
			});
			const unknown = await call(app, '/auth/login', {
				body: { kodePegawai: 'tidak-ada', password: 'salah-salah' }
			});
			expect(wrong.status).toBe(401);
			expect(unknown.status).toBe(401);
			expect(wrong.json).toEqual(unknown.json);
			expect(wrong.headers.getSetCookie()).toHaveLength(0);
		});

		test('akun nonaktif tidak bisa login', async () => {
			const app = makeApp();
			await createUser({ kode: 'nonaktif', password: 'rahasia-123', isActive: false });
			const res = await call(app, '/auth/login', {
				body: { kodePegawai: 'nonaktif', password: 'rahasia-123' }
			});
			expect(res.status).toBe(401);
		});

		test('validasi input → 422 dengan pesan per field', async () => {
			const res = await call(makeApp(), '/auth/login', { body: { kodePegawai: '', password: '' } });
			expect(res.status).toBe(422);
			expect(res.json.error.code).toBe('VALIDATION');
			expect(res.json.error.fields.kodePegawai).toBe('Kode pegawai wajib diisi');
		});

		test('mencatat audit login sukses & gagal tanpa menyimpan password', async () => {
			const app = makeApp();
			await createUser({ kode: 'siti', password: 'rahasia-123' });
			await call(app, '/auth/login', { body: { kodePegawai: 'siti', password: 'keliru-123' } });
			await loginAs(app, 'siti', 'rahasia-123');

			const logs = await testDb().select().from(auditLogs);
			expect(logs.map((l) => l.action).sort()).toEqual(['login.failed', 'login.success']);
			expect(JSON.stringify(logs)).not.toContain('keliru-123');
			expect(JSON.stringify(logs)).not.toContain('rahasia-123');
		});
	});

	describe('rate-limit (AUTH-04)', () => {
		test('percobaan ke-6 dalam 15 menit ditolak 429 walau password benar', async () => {
			const app = makeApp();
			await createUser({ kode: 'andi', password: 'rahasia-123' });
			for (let i = 0; i < 5; i++) {
				const r = await call(app, '/auth/login', {
					body: { kodePegawai: 'andi', password: `salah-${i}` }
				});
				expect(r.status).toBe(401);
			}
			const blocked = await call(app, '/auth/login', {
				body: { kodePegawai: 'andi', password: 'rahasia-123' }
			});
			expect(blocked.status).toBe(429);
			expect(blocked.json.error.code).toBe('TOO_MANY_ATTEMPTS');
		});

		test('batas per IP+kode tidak memblokir IP lain', async () => {
			const app = makeApp();
			await createUser({ kode: 'andi', password: 'rahasia-123' });
			for (let i = 0; i < 5; i++) {
				await call(app, '/auth/login', {
					body: { kodePegawai: 'andi', password: 'salah' },
					ip: '10.0.0.9'
				});
			}
			const otherIp = await call(app, '/auth/login', {
				body: { kodePegawai: 'andi', password: 'rahasia-123' },
				ip: '10.0.0.10'
			});
			expect(otherIp.status).toBe(200);
		});

		test('login sukses mengosongkan hitungan gagal', async () => {
			const app = makeApp();
			await createUser({ kode: 'andi', password: 'rahasia-123' });
			for (let i = 0; i < 4; i++) {
				await call(app, '/auth/login', { body: { kodePegawai: 'andi', password: 'salah' } });
			}
			await loginAs(app, 'andi', 'rahasia-123');
			for (let i = 0; i < 4; i++) {
				await call(app, '/auth/login', { body: { kodePegawai: 'andi', password: 'salah' } });
			}
			const res = await call(app, '/auth/login', {
				body: { kodePegawai: 'andi', password: 'rahasia-123' }
			});
			expect(res.status).toBe(200);
		});
	});

	describe('sesi', () => {
		test('tanpa cookie → 401', async () => {
			const res = await call(makeApp(), '/auth/me');
			expect(res.status).toBe(401);
			expect(res.json.error.code).toBe('UNAUTHORIZED');
		});

		test('token palsu → 401', async () => {
			const res = await call(makeApp(), '/auth/me', { cookie: `${SESSION_COOKIE}=palsu` });
			expect(res.status).toBe(401);
		});

		test('sesi kedaluwarsa → 401 dan dihapus', async () => {
			const app = makeApp();
			await createUser({ kode: 'andi', password: 'rahasia-123' });
			const { cookie } = await loginAs(app, 'andi', 'rahasia-123');
			await testDb()
				.update(sessions)
				.set({ expiresAt: new Date(Date.now() - 1000) });

			expect((await call(app, '/auth/me', { cookie })).status).toBe(401);
			expect(await testDb().select().from(sessions)).toHaveLength(0);
		});

		test('sesi diperpanjang bila sisa waktu < separuh TTL', async () => {
			const app = makeApp({ sessionTtlHours: 8 });
			await createUser({ kode: 'andi', password: 'rahasia-123' });
			const { cookie } = await loginAs(app, 'andi', 'rahasia-123');
			const soon = new Date(Date.now() + 60 * 60 * 1000);
			await testDb().update(sessions).set({ expiresAt: soon });

			await call(app, '/auth/me', { cookie });
			const [row] = await testDb().select().from(sessions);
			expect(row!.expiresAt.getTime()).toBeGreaterThan(Date.now() + 7 * 60 * 60 * 1000);
		});

		test('logout mencabut sesi di server', async () => {
			const app = makeApp();
			await createUser({ kode: 'andi', password: 'rahasia-123' });
			const { cookie } = await loginAs(app, 'andi', 'rahasia-123');

			const out = await call(app, '/auth/logout', { method: 'POST', cookie });
			expect(out.status).toBe(200);
			expect((await call(app, '/auth/me', { cookie })).status).toBe(401);
		});
	});

	describe('ganti password (AUTH-05, AUTH-06)', () => {
		test('akun wajib-ganti hanya boleh ke /auth/me, /logout, /change-password', async () => {
			const app = makeApp();
			await createUser({
				kode: 'admin',
				password: 'sementara-1',
				role: 'admin',
				mustChangePassword: true
			});
			const { cookie, user } = await loginAs(app, 'admin', 'sementara-1');
			expect(user.mustChangePassword).toBe(true);

			expect((await call(app, '/auth/me', { cookie })).status).toBe(200);
			const blocked = await call(app, `/users/${user.id}/reset-password`, {
				method: 'POST',
				cookie
			});
			expect(blocked.status).toBe(403);
			expect(blocked.json.error.code).toBe('PASSWORD_CHANGE_REQUIRED');
		});

		test('berhasil: flag wajib-ganti hilang, sesi lain dicabut, sesi ini tetap', async () => {
			const app = makeApp();
			const id = await createUser({
				kode: 'andi',
				password: 'sementara-1',
				mustChangePassword: true
			});
			const a = await loginAs(app, 'andi', 'sementara-1', '10.0.0.1');
			const b = await loginAs(app, 'andi', 'sementara-1', '10.0.0.2');

			const res = await call(app, '/auth/change-password', {
				cookie: a.cookie,
				body: { oldPassword: 'sementara-1', newPassword: 'password-baru-9' }
			});
			expect(res.status).toBe(200);

			const me = await call(app, '/auth/me', { cookie: a.cookie });
			expect(me.json.user.mustChangePassword).toBe(false);
			expect((await call(app, '/auth/me', { cookie: b.cookie })).status).toBe(401);

			const [row] = await testDb().select().from(users).where(eq(users.id, id));
			expect(row!.passwordHash.startsWith('$argon2id$')).toBe(true);
			await loginAs(app, 'andi', 'password-baru-9');
		});

		test('password lama salah → 400 di field oldPassword', async () => {
			const app = makeApp();
			await createUser({ kode: 'andi', password: 'rahasia-123' });
			const { cookie } = await loginAs(app, 'andi', 'rahasia-123');
			const res = await call(app, '/auth/change-password', {
				cookie,
				body: { oldPassword: 'keliru-123', newPassword: 'password-baru-9' }
			});
			expect(res.status).toBe(400);
			expect(res.json.error.fields.oldPassword).toBe('Password lama salah');
		});

		test('password baru < 8 karakter → 422', async () => {
			const app = makeApp();
			await createUser({ kode: 'andi', password: 'rahasia-123' });
			const { cookie } = await loginAs(app, 'andi', 'rahasia-123');
			const res = await call(app, '/auth/change-password', {
				cookie,
				body: { oldPassword: 'rahasia-123', newPassword: 'pendek' }
			});
			expect(res.status).toBe(422);
			expect(res.json.error.fields.newPassword).toBe('Password baru minimal 8 karakter');
		});

		test('password baru sama dengan lama → 400', async () => {
			const app = makeApp();
			await createUser({ kode: 'andi', password: 'rahasia-123' });
			const { cookie } = await loginAs(app, 'andi', 'rahasia-123');
			const res = await call(app, '/auth/change-password', {
				cookie,
				body: { oldPassword: 'rahasia-123', newPassword: 'rahasia-123' }
			});
			expect(res.status).toBe(400);
		});
	});
});
