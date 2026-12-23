import { readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { auditLogs, evaluasi, kinerja } from '@kinerja/db';
import { LAMPIRAN_MAX_BYTES, toWib, type KinerjaInput, type StatusKinerja } from '@kinerja/shared';
import { beforeEach, describe, expect, test } from 'bun:test';
import { eq } from 'drizzle-orm';
import {
	call,
	createPegawaiUser,
	createUser,
	hasTestDb,
	loginAs,
	makeApp,
	resetDb,
	testDb,
	TEST_STORAGE
} from '../../../test/helpers';

const NIP_A = '199001012020121001';
const NIP_B = '198505052010012002';
const PDF = new TextEncoder().encode('%PDF-1.7\nisi');

const input = (over: Partial<KinerjaInput> = {}): KinerjaInput => ({
	tanggal: '2026-03-10',
	waktu: '08:30',
	deskripsiPekerjaan: 'Penyuluhan padi',
	hasilPekerjaan: '20 petani hadir',
	keterangan: '',
	...over
});

const lampiranForm = (data: Uint8Array<ArrayBuffer>, name = 'bukti.pdf') => {
	const form = new FormData();
	form.append('lampiran', new File([data], name));
	return form;
};

describe.skipIf(!hasTestDb)('kinerja sendiri (KIN-01..09)', () => {
	beforeEach(resetDb);

	async function setup() {
		const app = makeApp();
		const a = await createPegawaiUser(NIP_A);
		const { cookie } = await loginAs(app, NIP_A, 'pegawai-pass-1');
		const add = async (over: Partial<KinerjaInput> = {}) =>
			(await call(app, '/me/kinerja', { cookie, body: input(over) })).json.kode as string;
		const get = async (kode: string) => (await call(app, `/me/kinerja/${kode}`, { cookie })).json;
		const patch = (kode: string, over: Partial<KinerjaInput> = {}) =>
			call(app, `/me/kinerja/${kode}`, { method: 'PATCH', cookie, body: input(over) });
		const setStatus = (kode: string, status: StatusKinerja) =>
			testDb()
				.update(kinerja)
				.set({
					status,
					alasanPenolakan: status === 'ditolak' ? 'Kurang lengkap' : null,
					verifiedAt: new Date()
				})
				.where(eq(kinerja.kode, kode));
		return { app, a, cookie, add, get, patch, setStatus };
	}

	test('input: status menunggu, kode dari server, waktu WIB, teks tersimpan apa adanya', async () => {
		const { app, cookie, get } = await setup();
		const res = await call(app, '/me/kinerja', {
			cookie,
			body: {
				...input({
					deskripsiPekerjaan: '<script>alert(1)</script>\r\nBaris dua',
					hasilPekerjaan: '[1] daftar'
				}),
				kode: 'KIN-PALSU',
				pegawaiId: 999,
				status: 'diterima'
			}
		});
		expect(res.status).toBe(200);
		expect(res.json.kode).toMatch(/^KIN-\d{6}-\d{6}$/);
		expect(await get(res.json.kode)).toMatchObject({
			status: 'menunggu',
			tanggal: '2026-03-10T01:30:00.000Z',
			deskripsiPekerjaan: '<script>alert(1)</script>\nBaris dua',
			hasilPekerjaan: '[1] daftar',
			keterangan: null
		});
	});

	test('validasi: wajib, terlalu panjang, tanggal tidak ada, masa depan (KIN-06)', async () => {
		const { app, cookie } = await setup();
		const fields = async (over: Partial<KinerjaInput>) => {
			const res = await call(app, '/me/kinerja', { cookie, body: input(over) });
			expect(res.status).toBe(422);
			return Object.keys(res.json.error.fields).sort();
		};
		expect(
			await fields({ tanggal: '', waktu: '', deskripsiPekerjaan: ' ', hasilPekerjaan: '' })
		).toEqual(['deskripsiPekerjaan', 'hasilPekerjaan', 'tanggal', 'waktu']);
		expect(await fields({ tanggal: '2026-02-30' })).toEqual(['tanggal']);
		expect(await fields({ deskripsiPekerjaan: 'x'.repeat(2001) })).toEqual(['deskripsiPekerjaan']);
		const besok = toWib(new Date(Date.now() + 24 * 3600_000));
		expect(await fields(besok)).toEqual(['tanggal']);
		// beberapa menit lalu tetap boleh
		const tadi = toWib(new Date(Date.now() - 60_000));
		expect((await call(app, '/me/kinerja', { cookie, body: input(tadi) })).status).toBe(200);
	});

	test('IDOR: semua operasi pada kinerja pegawai lain → 404 dan data tidak berubah (KIN-04)', async () => {
		const { app, cookie, add, get } = await setup();
		const kode = await add();
		await call(app, `/me/kinerja/${kode}/lampiran`, { cookie, body: lampiranForm(PDF) });
		await createPegawaiUser(NIP_B);
		const b = (await loginAs(app, NIP_B, 'pegawai-pass-1')).cookie;

		const path = `/me/kinerja/${kode}`;
		for (const opts of [
			{ path },
			{ path, method: 'PATCH', body: input({ deskripsiPekerjaan: 'Diretas' }) },
			{ path, method: 'PATCH', body: input({ deskripsiPekerjaan: '' }) },
			{ path, method: 'DELETE' },
			{ path: `${path}/lampiran` },
			{ path: `${path}/lampiran`, body: lampiranForm(PDF) },
			{ path: `${path}/lampiran`, method: 'DELETE' }
		]) {
			expect((await call(app, opts.path, { ...opts, cookie: b })).status).toBe(404);
		}
		expect((await call(app, '/me/kinerja', { cookie: b })).json.meta.total).toBe(0);
		expect(await get(kode)).toMatchObject({
			deskripsiPekerjaan: 'Penyuluhan padi',
			lampiran: 'pdf'
		});
	});

	test('admin & pimpinan → 403, tanpa login → 401', async () => {
		const { app } = await setup();
		await createUser({ kode: 'admin', password: 'admin-pass-1', role: 'admin' });
		await createPegawaiUser(NIP_B, 'pimpinan');
		const cookies = [
			(await loginAs(app, 'admin', 'admin-pass-1')).cookie,
			(await loginAs(app, NIP_B, 'pegawai-pass-1')).cookie
		];
		for (const cookie of cookies) {
			expect((await call(app, '/me/kinerja', { cookie })).status).toBe(403);
			expect((await call(app, '/me/kinerja', { cookie, body: input() })).status).toBe(403);
		}
		expect((await call(app, '/me/kinerja')).status).toBe(401);
	});

	test('menunggu bisa diubah; diterima terkunci total → 409 (KIN-05)', async () => {
		const { app, cookie, add, get, patch, setStatus } = await setup();
		const kode = await add();
		expect((await patch(kode, { hasilPekerjaan: 'Baru' })).json).toMatchObject({
			hasilPekerjaan: 'Baru',
			status: 'menunggu'
		});

		await setStatus(kode, 'diterima');
		expect((await patch(kode, { hasilPekerjaan: 'Curang' })).status).toBe(409);
		const path = `/me/kinerja/${kode}`;
		expect((await call(app, path, { method: 'DELETE', cookie })).status).toBe(409);
		const up = await call(app, `${path}/lampiran`, { cookie, body: lampiranForm(PDF) });
		expect(up.status).toBe(409);
		expect(await get(kode)).toMatchObject({
			hasilPekerjaan: 'Baru',
			status: 'diterima',
			lampiran: null
		});
	});

	test('mengubah yang ditolak = ajukan ulang: status, alasan, dan evaluasi lama bersih', async () => {
		const { a, add, get, patch, setStatus } = await setup();
		const kode = await add();
		await setStatus(kode, 'ditolak');
		const [row] = await testDb().select().from(kinerja);
		await testDb().insert(evaluasi).values({
			kode: 'EVA-1',
			kinerjaId: row!.id,
			evaluatorId: a.userId,
			tanggal: '2026-03-11',
			predikat: 'kurang',
			hasilEvaluasi: 'Perbaiki'
		});
		expect(await get(kode)).toMatchObject({
			alasanPenolakan: 'Kurang lengkap',
			evaluasi: { predikat: 'kurang', hasilEvaluasi: 'Perbaiki' }
		});

		expect((await patch(kode)).json).toMatchObject({
			status: 'menunggu',
			alasanPenolakan: null,
			verifiedAt: null,
			evaluasi: null
		});
		expect((await testDb().select().from(auditLogs)).map((l) => l.action)).toContain(
			'kinerja.resubmit'
		);
	});

	test('daftar: terbaru dulu, filter bulan WIB, tahun, status, dan cari', async () => {
		const { app, cookie, add, setStatus } = await setup();
		const jan = await add({ tanggal: '2026-01-01', waktu: '00:30', deskripsiPekerjaan: 'Rapat' });
		const mar = await add();
		const lama = await add({ tanggal: '2025-12-31', waktu: '23:59' });
		await setStatus(mar, 'diterima');
		const list = async (qs: string) =>
			(await call(app, `/me/kinerja?${qs}`, { cookie })).json.data.map(
				(k: { kode: string }) => k.kode
			);

		expect(await list('')).toEqual([mar, jan, lama]);
		expect(await list('tahun=2026&bulan=1')).toEqual([jan]);
		expect(await list('tahun=2025')).toEqual([lama]);
		expect(await list('status=diterima&bulan=&tahun=')).toEqual([mar]);
		expect(await list('q=rapat')).toEqual([jan]);
		expect((await call(app, '/me/kinerja?bulan=13', { cookie })).status).toBe(422);
		expect((await call(app, '/me/kinerja?status=x', { cookie })).status).toBe(422);
	});

	test('input bersamaan menghasilkan kode unik', async () => {
		const { add } = await setup();
		const kode = await Promise.all(Array.from({ length: 8 }, () => add()));
		expect(new Set(kode).size).toBe(8);
	});

	test('lampiran: unggah, ambil, ganti, hapus; berkas ikut terhapus dari disk', async () => {
		const { app, cookie, add } = await setup();
		const files = async () =>
			(await readdir(join(TEST_STORAGE, 'lampiran')).catch(() => [])).length;
		const kode = await add();
		const path = `/me/kinerja/${kode}/lampiran`;
		const before = await files();

		expect((await call(app, path, { cookie, body: lampiranForm(PDF) })).json.lampiran).toBe('pdf');
		const res = await fetch(`http://127.0.0.1:${app.server!.port}/api/v1${path}`, {
			headers: { cookie }
		});
		expect(res.headers.get('content-type')).toBe('application/pdf');
		expect(res.headers.get('content-disposition')).toBe(`inline; filename="${kode}.pdf"`);
		expect(new Uint8Array(await res.arrayBuffer())).toEqual(PDF);

		await call(app, path, { cookie, body: lampiranForm(PDF) });
		expect(await files()).toBe(before + 1);
		expect((await call(app, path, { method: 'DELETE', cookie })).json.lampiran).toBeNull();
		expect(await files()).toBe(before);
		expect((await call(app, path, { cookie })).status).toBe(404);

		await call(app, path, { cookie, body: lampiranForm(PDF) });
		await call(app, `/me/kinerja/${kode}`, { method: 'DELETE', cookie });
		expect(await files()).toBe(before);
	});

	test('lampiran palsu atau > 5 MB → 422 dan tidak tersimpan', async () => {
		const { app, cookie, add, get } = await setup();
		const kode = await add();
		const big = new Uint8Array(LAMPIRAN_MAX_BYTES + 1);
		big.set(PDF);
		const html = new TextEncoder().encode('<html><script>alert(1)</script>');
		for (const body of [lampiranForm(html), lampiranForm(big)]) {
			const res = await call(app, `/me/kinerja/${kode}/lampiran`, { cookie, body });
			expect(res.status).toBe(422);
			expect(res.json.error.fields.lampiran).toBeString();
		}
		expect((await get(kode)).lampiran).toBeNull();
	});
});
