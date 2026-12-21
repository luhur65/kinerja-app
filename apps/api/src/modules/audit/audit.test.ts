import { auditLogs } from '@kinerja/db';
import { beforeEach, describe, expect, test } from 'bun:test';
import { containsPattern } from '../../lib/sql';
import {
	call,
	createUser,
	hasTestDb,
	loginAs,
	makeApp,
	resetDb,
	testDb
} from '../../../test/helpers';

describe('containsPattern', () => {
	test('meng-escape karakter wildcard LIKE', () => {
		expect(containsPattern('a%b_c\\d')).toBe('%a\\%b\\_c\\\\d%');
	});
});

describe.skipIf(!hasTestDb)('GET /audit (AUD-02)', () => {
	beforeEach(resetDb);

	async function setup() {
		const app = makeApp();
		await createUser({ kode: 'admin', password: 'admin-pass-1', role: 'admin' });
		await createUser({ kode: '199001012020121001', password: 'pegawai-pass-1' });
		await createUser({ kode: 'pimpinan1', password: 'pimpinan-pass-1', role: 'pimpinan' });
		const admin = await loginAs(app, 'admin', 'admin-pass-1');
		return { app, admin };
	}

	test('pegawai & pimpinan → 403, tanpa login → 401', async () => {
		const { app } = await setup();
		expect((await call(app, '/audit')).status).toBe(401);
		for (const [kode, pass] of [
			['199001012020121001', 'pegawai-pass-1'],
			['pimpinan1', 'pimpinan-pass-1']
		] as const) {
			const { cookie } = await loginAs(app, kode, pass);
			expect((await call(app, '/audit', { cookie })).status).toBe(403);
		}
	});

	test('admin: data terbaru dulu, berisi pelaku & meta paginasi', async () => {
		const { app, admin } = await setup();
		await call(app, '/auth/login', {
			body: { kodePegawai: '199001012020121001', password: 'salah-salah' }
		});
		const res = await call(app, '/audit', { cookie: admin.cookie });
		expect(res.status).toBe(200);
		expect(res.json.meta).toEqual({ page: 1, pageSize: 20, total: 2 });
		expect(res.json.data[0].action).toBe('login.failed');
		expect(res.json.data[0].actor.kodePegawai).toBe('199001012020121001');
		expect(res.json.data[1]).toMatchObject({
			action: 'login.success',
			actor: { kodePegawai: 'admin' }
		});
	});

	test('filter aksi & pencarian kode pegawai', async () => {
		const { app, admin } = await setup();
		await loginAs(app, '199001012020121001', 'pegawai-pass-1');
		const byAction = await call(app, '/audit?action=login.success&q=1990', {
			cookie: admin.cookie
		});
		expect(byAction.json.meta.total).toBe(1);
		expect(byAction.json.data[0].actor.kodePegawai).toBe('199001012020121001');

		const wildcard = await call(app, '/audit?q=%25', { cookie: admin.cookie });
		expect(wildcard.json.meta.total).toBe(0);
	});

	test('aksi tidak dikenal → 422', async () => {
		const { app, admin } = await setup();
		const res = await call(app, '/audit?action=hapus.semua', { cookie: admin.cookie });
		expect(res.status).toBe(422);
	});

	test('paginasi: pageSize dibatasi 100, page di luar jangkauan → data kosong', async () => {
		const { app, admin } = await setup();
		await testDb()
			.insert(auditLogs)
			.values(Array.from({ length: 120 }, () => ({ action: 'logout' })));
		const big = await call(app, '/audit?pageSize=500', { cookie: admin.cookie });
		expect(big.json.meta.pageSize).toBe(100);
		expect(big.json.data).toHaveLength(100);

		const p2 = await call(app, '/audit?page=2&pageSize=100', { cookie: admin.cookie });
		expect(p2.json.data).toHaveLength(21);

		const far = await call(app, '/audit?page=99', { cookie: admin.cookie });
		expect(far.json.data).toHaveLength(0);

		const junk = await call(app, '/audit?page=abc&pageSize=-1', { cookie: admin.cookie });
		expect(junk.json.meta).toMatchObject({ page: 1, pageSize: 20 });
	});
});
