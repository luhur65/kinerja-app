import { sessions, users } from '@kinerja/db';
import { beforeEach, describe, expect, test } from 'bun:test';
import { eq } from 'drizzle-orm';
import {
	call,
	createUser,
	hasTestDb,
	loginAs,
	makeApp,
	resetDb,
	testDb
} from '../../../test/helpers';

describe.skipIf(!hasTestDb)('users (admin)', () => {
	beforeEach(resetDb);

	async function setup() {
		const app = makeApp();
		const adminId = await createUser({ kode: 'admin', password: 'admin-pass-1', role: 'admin' });
		const pegawaiId = await createUser({ kode: 'pegawai1', password: 'pegawai-pass-1' });
		const pimpinanId = await createUser({
			kode: 'pimpinan1',
			password: 'pimpinan-pass-1',
			role: 'pimpinan'
		});
		const admin = await loginAs(app, 'admin', 'admin-pass-1');
		return { app, adminId, pegawaiId, pimpinanId, admin };
	}

	describe('RBAC', () => {
		test('pegawai & pimpinan tidak boleh reset password / ubah status → 403', async () => {
			const { app, adminId } = await setup();
			for (const [kode, pass] of [
				['pegawai1', 'pegawai-pass-1'],
				['pimpinan1', 'pimpinan-pass-1']
			] as const) {
				const { cookie } = await loginAs(app, kode, pass);
				const reset = await call(app, `/users/${adminId}/reset-password`, {
					method: 'POST',
					cookie
				});
				expect(reset.status).toBe(403);
				const status = await call(app, `/users/${adminId}/status`, {
					method: 'PATCH',
					cookie,
					body: { isActive: false }
				});
				expect(status.status).toBe(403);
			}
		});

		test('tanpa login → 401', async () => {
			const { app, pegawaiId } = await setup();
			const res = await call(app, `/users/${pegawaiId}/reset-password`, { method: 'POST' });
			expect(res.status).toBe(401);
		});
	});

	describe('reset password (AUTH-07)', () => {
		test('admin mendapat password sementara; sesi target dicabut; target wajib ganti', async () => {
			const { app, admin, pegawaiId } = await setup();
			const target = await loginAs(app, 'pegawai1', 'pegawai-pass-1');

			const res = await call(app, `/users/${pegawaiId}/reset-password`, {
				method: 'POST',
				cookie: admin.cookie
			});
			expect(res.status).toBe(200);
			expect(res.json.kodePegawai).toBe('pegawai1');
			expect(res.json.temporaryPassword).toMatch(/^[A-Za-z0-9]{12}$/);

			expect((await call(app, '/auth/me', { cookie: target.cookie })).status).toBe(401);
			expect(
				await call(app, '/auth/login', {
					body: { kodePegawai: 'pegawai1', password: 'pegawai-pass-1' }
				})
			).toMatchObject({ status: 401 });

			const relogin = await loginAs(app, 'pegawai1', res.json.temporaryPassword);
			expect(relogin.user.mustChangePassword).toBe(true);
		});

		test('akun tidak ada → 404', async () => {
			const { app, admin } = await setup();
			const res = await call(app, '/users/99999/reset-password', {
				method: 'POST',
				cookie: admin.cookie
			});
			expect(res.status).toBe(404);
		});

		test('id tidak valid → 422', async () => {
			const { app, admin } = await setup();
			const res = await call(app, '/users/abc/reset-password', {
				method: 'POST',
				cookie: admin.cookie
			});
			expect(res.status).toBe(422);
		});
	});

	describe('aktif/nonaktif (AUTH-08)', () => {
		test('nonaktifkan: sesi dicabut & tidak bisa login; aktifkan kembali: bisa login', async () => {
			const { app, admin, pegawaiId } = await setup();
			const target = await loginAs(app, 'pegawai1', 'pegawai-pass-1');

			const off = await call(app, `/users/${pegawaiId}/status`, {
				method: 'PATCH',
				cookie: admin.cookie,
				body: { isActive: false }
			});
			expect(off.status).toBe(200);
			expect((await call(app, '/auth/me', { cookie: target.cookie })).status).toBe(401);
			expect(
				await testDb().select().from(sessions).where(eq(sessions.userId, pegawaiId))
			).toHaveLength(0);
			expect(
				(
					await call(app, '/auth/login', {
						body: { kodePegawai: 'pegawai1', password: 'pegawai-pass-1' }
					})
				).status
			).toBe(401);

			await call(app, `/users/${pegawaiId}/status`, {
				method: 'PATCH',
				cookie: admin.cookie,
				body: { isActive: true }
			});
			await loginAs(app, 'pegawai1', 'pegawai-pass-1', '10.0.0.77');
		});

		test('admin tidak bisa menonaktifkan diri sendiri → 409', async () => {
			const { app, admin, adminId } = await setup();
			const res = await call(app, `/users/${adminId}/status`, {
				method: 'PATCH',
				cookie: admin.cookie,
				body: { isActive: false }
			});
			expect(res.status).toBe(409);
			const [row] = await testDb().select().from(users).where(eq(users.id, adminId));
			expect(row!.isActive).toBe(true);
		});
	});
});
