import { auditLogs, jabatan, pegawai } from '@kinerja/db';
import { MASTER_CONFIG, MASTER_ENTITIES } from '@kinerja/shared';
import { beforeEach, describe, expect, test } from 'bun:test';
import {
	call,
	createUser,
	hasTestDb,
	loginAs,
	makeApp,
	resetDb,
	testDb
} from '../../../test/helpers';

describe.skipIf(!hasTestDb)('master data (MST-01..05)', () => {
	beforeEach(resetDb);

	async function setup() {
		const app = makeApp();
		await createUser({ kode: 'admin', password: 'admin-pass-1', role: 'admin' });
		const { cookie } = await loginAs(app, 'admin', 'admin-pass-1');
		const add = (entity: string, body: object) => call(app, `/master/${entity}`, { cookie, body });
		return { app, cookie, add };
	}

	test.each([...MASTER_ENTITIES])('%s: buat, lihat, ubah, hapus', async (entity) => {
		const { app, cookie, add } = await setup();
		const { prefix } = MASTER_CONFIG[entity];

		const created = await add(entity, { nama: '  Contoh   Satu ' });
		expect(created.status).toBe(200);
		expect(created.json).toMatchObject({
			kode: `${prefix}-001`,
			nama: 'Contoh Satu',
			jumlahPegawai: 0
		});
		expect((await add(entity, { nama: 'Contoh Dua' })).json.kode).toBe(`${prefix}-002`);

		const path = `/master/${entity}/${created.json.id}`;
		const updated = await call(app, path, { method: 'PATCH', cookie, body: { nama: 'Diubah' } });
		expect(updated.json).toMatchObject({ kode: `${prefix}-001`, nama: 'Diubah' });
		expect((await call(app, path, { cookie })).json.nama).toBe('Diubah');

		expect((await call(app, path, { method: 'DELETE', cookie })).status).toBe(200);
		expect((await call(app, path, { cookie })).status).toBe(404);
		expect((await call(app, `/master/${entity}`, { cookie })).json.meta.total).toBe(1);
	});

	test('selain admin → 403, tanpa login → 401', async () => {
		const { app, add } = await setup();
		const id = (await add('jabatan', { nama: 'A' })).json.id;
		await createUser({ kode: 'p1', password: 'pegawai-pass-1' });
		await createUser({ kode: 'pim1', password: 'pimpinan-pass-1', role: 'pimpinan' });
		const cookies = [
			(await loginAs(app, 'p1', 'pegawai-pass-1')).cookie,
			(await loginAs(app, 'pim1', 'pimpinan-pass-1')).cookie,
			undefined
		];
		for (const cookie of cookies) {
			const expected = cookie ? 403 : 401;
			const item = `/master/jabatan/${id}`;
			const body = { nama: 'X' };
			expect((await call(app, '/master/jabatan', { cookie })).status).toBe(expected);
			expect((await call(app, '/master/jabatan', { cookie, body })).status).toBe(expected);
			expect((await call(app, item, { cookie })).status).toBe(expected);
			expect((await call(app, item, { method: 'PATCH', cookie, body })).status).toBe(expected);
			expect((await call(app, item, { method: 'DELETE', cookie })).status).toBe(expected);
		}
	});

	test('nama kembar ditolak 409 di field nama, tanpa membedakan huruf besar', async () => {
		const { add } = await setup();
		await add('pangkat', { nama: 'Penata' });
		const res = await add('pangkat', { nama: 'PENATA' });
		expect(res.status).toBe(409);
		expect(res.json.error.fields.nama).toBe('Nama pangkat sudah dipakai');
		// entitas lain tidak terpengaruh
		expect((await add('jabatan', { nama: 'Penata' })).status).toBe(200);
	});

	test('simpan tanpa mengubah nama berhasil; memakai nama record lain ditolak (MST-03)', async () => {
		const { app, cookie, add } = await setup();
		const a = (await add('golongan', { nama: 'IA' })).json;
		await add('golongan', { nama: 'IB' });
		const patch = (nama: string) =>
			call(app, `/master/golongan/${a.id}`, { method: 'PATCH', cookie, body: { nama } });
		expect((await patch('IA')).status).toBe(200);
		expect((await patch('IB')).status).toBe(409);
	});

	test('nama kosong atau terlalu panjang → 422', async () => {
		const { add } = await setup();
		for (const nama of ['', '   ', 'x'.repeat(51)]) {
			const res = await add('golongan', { nama });
			expect(res.status).toBe(422);
			expect(res.json.error.fields.nama).toBeString();
		}
	});

	test('wilayah menyimpan alamat wilayah; entitas lain mengabaikannya', async () => {
		const { add } = await setup();
		const region = { kecamatan: 'Percut Sei Tuan', kabupaten: 'Deli Serdang', kodePos: '20371' };
		expect((await add('wilayah', { nama: 'Percut', ...region })).json).toMatchObject(region);
		expect((await add('jabatan', { nama: 'Percut', ...region })).json.kecamatan).toBeNull();
		const bad = await add('wilayah', { nama: 'Kolam', kodePos: '12ab' });
		expect(bad.status).toBe(422);
		expect(bad.json.error.fields.kodePos).toBe('Kode pos harus 5 angka');
	});

	test('data yang dipakai pegawai tidak bisa dihapus (MST-04)', async () => {
		const { app, cookie, add } = await setup();
		const item = (await add('jabatan', { nama: 'Penyuluh' })).json;
		const userId = await createUser({ kode: 'p1', password: 'pegawai-pass-1' });
		await testDb().insert(pegawai).values({
			userId,
			nip: '199001012020121001',
			nama: 'Budi',
			jenisKelamin: 'L',
			jabatanId: item.id
		});
		const res = await call(app, `/master/jabatan/${item.id}`, { method: 'DELETE', cookie });
		expect(res.status).toBe(409);
		expect(res.json.error.message).toContain('masih dipakai 1 pegawai');
		expect(await testDb().select().from(jabatan)).toHaveLength(1);
	});

	test('pencarian nama & kode, wildcard dianggap teks biasa', async () => {
		const { app, cookie, add } = await setup();
		for (const nama of ['Penyuluh', 'Penjaga', 'Kepala']) await add('jabatan', { nama });
		const total = async (q: string) =>
			(await call(app, `/master/jabatan?q=${encodeURIComponent(q)}`, { cookie })).json.meta.total;
		expect(await total('pen')).toBe(2);
		expect(await total('JAB-003')).toBe(1);
		expect(await total('%')).toBe(0);
	});

	test('pembuatan bersamaan menghasilkan kode unik', async () => {
		const { add } = await setup();
		const res = await Promise.all(['A', 'B', 'C', 'D'].map((nama) => add('jabatan', { nama })));
		expect(res.map((r) => r.status)).toEqual([200, 200, 200, 200]);
		expect(new Set(res.map((r) => r.json.kode)).size).toBe(4);
	});

	test('entitas tak dikenal → 404; perubahan tercatat di audit', async () => {
		const { app, cookie, add } = await setup();
		expect((await call(app, '/master/users', { cookie })).status).toBe(404);
		const item = (await add('jabatan', { nama: 'A' })).json;
		const path = `/master/jabatan/${item.id}`;
		await call(app, path, { method: 'PATCH', cookie, body: { nama: 'B' } });
		await call(app, path, { method: 'DELETE', cookie });
		const actions = (await testDb().select().from(auditLogs)).map((l) => l.action);
		expect(actions).toEqual(
			expect.arrayContaining(['master.create', 'master.update', 'master.delete'])
		);
	});
});
