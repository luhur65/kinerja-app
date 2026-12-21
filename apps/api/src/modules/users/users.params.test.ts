import { beforeEach, describe, expect, test } from 'bun:test';
import { call, createUser, hasTestDb, loginAs, makeApp, resetDb } from '../../../test/helpers';

// Regresi: t.Numeric pada params menyebabkan 500 di server Bun sungguhan (lihat lib/schema.ts)
describe.skipIf(!hasTestDb)('params ID di server sungguhan', () => {
	beforeEach(resetDb);

	test('pegawai → 403 (bukan 500) pada endpoint ber-params', async () => {
		const app = makeApp();
		const adminId = await createUser({ kode: 'admin', password: 'admin-pass-1', role: 'admin' });
		await createUser({ kode: 'p1', password: 'pegawai-pass-1' });
		const { cookie } = await loginAs(app, 'p1', 'pegawai-pass-1');
		const res = await call(app, `/users/${adminId}/reset-password`, { method: 'POST', cookie });
		expect(res.status).toBe(403);
	});

	test.each(['0', '-1', '1.5', 'abc', '01'])('ID "%s" → 422', async (id) => {
		const app = makeApp();
		await createUser({ kode: 'admin', password: 'admin-pass-1', role: 'admin' });
		const { cookie } = await loginAs(app, 'admin', 'admin-pass-1');
		const res = await call(app, `/users/${id}/reset-password`, { method: 'POST', cookie });
		expect(res.status).toBe(422);
	});
});
