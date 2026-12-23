import { readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { auditLogs, evaluasi, kinerja, pegawai, wilayahBinaan } from '@kinerja/db';
import { toWib, type EvaluasiInput, type KinerjaInput } from '@kinerja/shared';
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

const input = (over: Partial<KinerjaInput> = {}): KinerjaInput => ({
	tanggal: '2026-03-10',
	waktu: '08:30',
	deskripsiPekerjaan: 'Penyuluhan padi',
	hasilPekerjaan: '20 petani hadir',
	keterangan: '',
	...over
});

const nilai = (over: Partial<EvaluasiInput> = {}): EvaluasiInput => ({
	tanggal: '2026-03-12',
	predikat: 'baik',
	hasilEvaluasi: 'Laporan lengkap\nPertahankan',
	keterangan: '',
	...over
});

describe.skipIf(!hasTestDb)('verifikasi & evaluasi (VER-01..04, EVA-01..06)', () => {
	beforeEach(resetDb);

	async function setup() {
		const app = makeApp();
		const adminId = await createUser({ kode: 'adm', password: 'admin-pass-1', role: 'admin' });
		const a = await createPegawaiUser(NIP_A);
		const admin = (await loginAs(app, 'adm', 'admin-pass-1')).cookie;
		const peg = (await loginAs(app, NIP_A, 'pegawai-pass-1')).cookie;
		const add = async (over: Partial<KinerjaInput> = {}, cookie = peg) =>
			(await call(app, '/me/kinerja', { cookie, body: input(over) })).json.kode as string;
		const get = async (kode: string) =>
			(await call(app, `/kinerja/${kode}`, { cookie: admin })).json;
		const verify = async (kode: string, status: string, alasan = '', versi?: string) =>
			call(app, `/kinerja/${kode}/verifikasi`, {
				cookie: admin,
				body: { status, alasan, versi: versi ?? (await get(kode)).versi }
			});
		const nilaiKinerja = (kode: string, over: Partial<EvaluasiInput> = {}, method = 'POST') =>
			call(app, `/kinerja/${kode}/evaluasi`, { method, cookie: admin, body: nilai(over) });
		const list = async (qs = '') =>
			(await call(app, `/kinerja${qs}`, { cookie: admin })).json.data.map(
				(r: { kode: string }) => r.kode
			);
		return { app, adminId, a, admin, peg, add, get, verify, nilaiKinerja, list };
	}

	test('hanya admin; pimpinan hanya membaca detail; tanpa login → 401', async () => {
		const { app, peg, add, get } = await setup();
		const kode = await add();
		const { versi } = await get(kode);
		await createPegawaiUser(NIP_B, 'pimpinan');
		const pim = (await loginAs(app, NIP_B, 'pegawai-pass-1')).cookie;
		const requests = [
			{ path: '/kinerja' },
			{ path: '/evaluasi' },
			{ path: `/kinerja/${kode}` },
			{ path: `/kinerja/${kode}/lampiran` },
			{ path: `/kinerja/${kode}`, method: 'DELETE' },
			{ path: `/kinerja/${kode}/verifikasi`, body: { status: 'diterima', alasan: '', versi } },
			{ path: `/kinerja/${kode}/evaluasi`, body: nilai() },
			{ path: `/kinerja/${kode}/evaluasi`, method: 'PATCH', body: nilai() },
			{ path: `/kinerja/${kode}/evaluasi`, method: 'DELETE' }
		];
		for (const { path, ...opts } of requests) {
			expect((await call(app, path, { ...opts, cookie: peg })).status).toBe(403);
			const baca = path === `/kinerja/${kode}` && !('method' in opts);
			// Lampiran memang tidak ada (404), tetapi pimpinan tidak ditolak
			const lampiran = path.endsWith('/lampiran');
			expect((await call(app, path, { ...opts, cookie: pim })).status).toBe(
				baca ? 200 : lampiran ? 404 : 403
			);
			expect((await call(app, path, opts)).status).toBe(401);
		}
		expect((await get(kode)).status).toBe('menunggu');
	});

	test('terima: tercatat siapa & kapan, terkunci bagi pegawai, keputusan final (VER-02..04)', async () => {
		const { app, adminId, peg, add, verify } = await setup();
		const kode = await add();
		const res = await verify(kode, 'diterima', 'alasan ini diabaikan');
		expect(res.status).toBe(200);
		expect(res.json).toMatchObject({ status: 'diterima', alasanPenolakan: null, verifier: 'adm' });
		expect(Math.abs(Date.now() - Date.parse(res.json.verifiedAt))).toBeLessThan(5000);

		expect((await verify(kode, 'ditolak', 'berubah pikiran')).status).toBe(409);
		const patch = await call(app, `/me/kinerja/${kode}`, {
			method: 'PATCH',
			cookie: peg,
			body: input()
		});
		expect(patch.status).toBe(409);
		const logs = await testDb().select().from(auditLogs).where(eq(auditLogs.entity, 'kinerja'));
		expect(logs.map((l) => [l.action, l.userId, l.meta])).toEqual([
			['kinerja.accept', adminId, { kode }]
		]);
	});

	test('tolak: alasan wajib; pegawai melihatnya, mengajukan ulang, lalu bisa diverifikasi lagi', async () => {
		const { app, peg, add, verify, nilaiKinerja, get } = await setup();
		const kode = await add();
		const kosong = await verify(kode, 'ditolak', '  ');
		expect(kosong.status).toBe(422);
		expect(kosong.json.error.fields).toHaveProperty('alasan');
		expect((await verify(kode, 'menunggu')).status).toBe(422);
		expect((await verify(kode, 'ditolak', 'Foto\nkurang')).status).toBe(200);
		expect((await nilaiKinerja(kode, { predikat: 'kurang' })).status).toBe(200);

		const mine = () => call(app, `/me/kinerja/${kode}`, { cookie: peg });
		expect((await mine()).json).toMatchObject({
			status: 'ditolak',
			alasanPenolakan: 'Foto\nkurang',
			evaluasi: { predikat: 'kurang' }
		});
		const body = input({ hasilPekerjaan: 'Sudah dilengkapi' });
		await call(app, `/me/kinerja/${kode}`, { method: 'PATCH', cookie: peg, body });
		expect(await get(kode)).toMatchObject({ status: 'menunggu', verifier: null, evaluasi: null });
		expect((await verify(kode, 'diterima')).json.status).toBe('diterima');
	});

	test('isi berubah setelah dibuka admin → 409 dan tetap menunggu', async () => {
		const { app, peg, add, get, verify } = await setup();
		const kode = await add();
		const { versi } = await get(kode);
		const body = input({ hasilPekerjaan: '200 petani hadir' });
		await call(app, `/me/kinerja/${kode}`, { method: 'PATCH', cookie: peg, body });
		expect((await verify(kode, 'diterima', '', versi)).status).toBe(409);
		expect((await get(kode)).status).toBe('menunggu');
		expect((await verify(kode, 'diterima')).status).toBe(200);
	});

	test('dua keputusan bersamaan: tepat satu yang berlaku', async () => {
		const { add, verify, get } = await setup();
		const kode = await add();
		const { versi } = await get(kode);
		const res = await Promise.all([
			verify(kode, 'diterima', '', versi),
			verify(kode, 'ditolak', 'Tidak sesuai', versi)
		]);
		expect(res.map((r) => r.status).sort()).toEqual([200, 409]);
		expect((await get(kode)).status).toBe(res.find((r) => r.status === 200)!.json.status);
	});

	test('evaluasi: hanya setelah verifikasi, maksimal satu, identitas dari server', async () => {
		const { app, admin, adminId, add, verify, nilaiKinerja } = await setup();
		const kode = await add();
		expect((await nilaiKinerja(kode)).status).toBe(409);
		await verify(kode, 'diterima');

		const res = await call(app, `/kinerja/${kode}/evaluasi`, {
			cookie: admin,
			body: { ...nilai(), kode: 'EVA-PALSU', evaluatorId: 999, kinerjaId: 999 }
		});
		expect(res.status).toBe(200);
		expect(res.json.evaluator).toBe('adm');
		expect(res.json.evaluasi).toMatchObject({
			tanggal: '2026-03-12',
			predikat: 'baik',
			hasilEvaluasi: 'Laporan lengkap\nPertahankan',
			keterangan: null
		});
		expect(res.json.evaluasi.kode).toMatch(/^EVA-\d{6}-\d{6}$/);
		expect((await testDb().select().from(evaluasi))[0]?.evaluatorId).toBe(adminId);
		expect((await nilaiKinerja(kode)).status).toBe(409);
	});

	test('evaluasi bersamaan: kinerja sama → satu menang; kinerja berbeda → semua berhasil', async () => {
		const { add, verify, nilaiKinerja } = await setup();
		const kodes = await Promise.all(Array.from({ length: 6 }, () => add()));
		await Promise.all(kodes.map((k) => verify(k, 'diterima')));
		const [first, ...rest] = kodes;
		const same = await Promise.all([nilaiKinerja(first!), nilaiKinerja(first!)]);
		expect(same.map((r) => r.status).sort()).toEqual([200, 409]);
		const others = await Promise.all(rest.map((k) => nilaiKinerja(k)));
		expect(others.map((r) => r.status)).toEqual([200, 200, 200, 200, 200]);
		const rows = await testDb().select().from(evaluasi);
		expect(new Set(rows.map((r) => r.kode)).size).toBe(6);
	});

	test('evaluasi: validasi, ubah, hapus, lalu bisa dibuat lagi', async () => {
		const { app, admin, add, verify, nilaiKinerja, get } = await setup();
		const kode = await add();
		await verify(kode, 'diterima');
		expect((await nilaiKinerja(kode, {}, 'PATCH')).status).toBe(404);

		const besok = toWib(new Date(Date.now() + 24 * 3600_000)).tanggal;
		const salah = await nilaiKinerja(kode, {
			predikat: 'hebat',
			hasilEvaluasi: '',
			tanggal: besok
		});
		expect(salah.status).toBe(422);
		expect(Object.keys(salah.json.error.fields).sort()).toEqual([
			'hasilEvaluasi',
			'predikat',
			'tanggal'
		]);
		expect((await nilaiKinerja(kode, { tanggal: '2026-02-30' })).status).toBe(422);
		expect((await nilaiKinerja(kode, { tanggal: toWib(new Date()).tanggal })).status).toBe(200);

		const before = (await get(kode)).evaluasi.kode;
		const ubah = await nilaiKinerja(kode, { predikat: 'cukup', keterangan: 'Direvisi' }, 'PATCH');
		expect(ubah.json.evaluasi).toMatchObject({
			kode: before,
			predikat: 'cukup',
			keterangan: 'Direvisi'
		});
		const hapus = () => call(app, `/kinerja/${kode}/evaluasi`, { method: 'DELETE', cookie: admin });
		expect((await hapus()).status).toBe(200);
		expect((await hapus()).status).toBe(404);
		expect(await get(kode)).toMatchObject({ status: 'diterima', evaluasi: null });
		expect((await nilaiKinerja(kode)).status).toBe(200);
		const logs = await testDb().select().from(auditLogs).where(eq(auditLogs.entity, 'evaluasi'));
		expect(logs.map((l) => l.action).sort()).toEqual([
			'evaluasi.create',
			'evaluasi.create',
			'evaluasi.delete',
			'evaluasi.update'
		]);
	});

	test('daftar: antrean menunggu bawaan, status, wilayah, rentang WIB, cari (VER-01)', async () => {
		const { app, admin, add, verify, nilaiKinerja, list } = await setup();
		const b = await createPegawaiUser(NIP_B);
		const [w] = await testDb()
			.insert(wilayahBinaan)
			.values({ kode: 'WIL-001', nama: 'Medan Kota' })
			.$returningId();
		await testDb()
			.update(pegawai)
			.set({ wilayahBinaanId: w!.id, nama: 'Siti Aminah' })
			.where(eq(pegawai.id, b.pegawaiId));
		const cookieB = (await loginAs(app, NIP_B, 'pegawai-pass-1')).cookie;

		const baru = await add({ tanggal: '2026-04-02' });
		const lama = await add({ tanggal: '2026-04-01', waktu: '00:10' }, cookieB);
		const terima = await add({ tanggal: '2026-03-01' });
		const tolak = await add({ tanggal: '2026-03-02', deskripsiPekerjaan: 'Rapat 100%' });
		await verify(terima, 'diterima');
		await verify(tolak, 'ditolak', 'Kurang');
		await nilaiKinerja(terima);

		expect(await list()).toEqual([lama, baru]);
		expect(await list('?status=semua')).toEqual([baru, lama, tolak, terima]);
		expect(await list('?status=belum_dievaluasi')).toEqual([tolak]);
		expect(await list('?status=diterima')).toEqual([terima]);
		expect(await list(`?status=semua&wilayah=${w!.id}`)).toEqual([lama]);
		expect(await list('?status=semua&dari=2026-04-01&sampai=2026-04-01')).toEqual([lama]);
		expect(await list('?status=semua&sampai=2026-03-31')).toEqual([tolak, terima]);
		expect(await list('?status=semua&q=aminah')).toEqual([lama]);
		expect(await list(`?status=semua&q=${NIP_B}`)).toEqual([lama]);
		expect(await list('?status=semua&q=100%25')).toEqual([tolak]);

		const page = (await call(app, '/kinerja?status=semua&pageSize=10&page=1', { cookie: admin }))
			.json;
		expect(page.meta.total).toBe(4);
		expect(page.data[1].pegawai).toMatchObject({
			nama: 'Siti Aminah',
			wilayahBinaan: 'Medan Kota'
		});
		for (const qs of ['?status=apa', '?dari=2026-02-30', '?wilayah=x']) {
			expect((await call(app, `/kinerja${qs}`, { cookie: admin })).status).toBe(422);
		}
	});

	test('daftar evaluasi: predikat, rentang tanggal, cari (EVA-04)', async () => {
		const { app, admin, add, verify, nilaiKinerja } = await setup();
		const [x, y] = [await add(), await add()];
		await verify(x, 'diterima');
		await verify(y, 'ditolak', 'Kurang');
		await nilaiKinerja(x, { predikat: 'sangat_baik', tanggal: '2026-03-12' });
		await nilaiKinerja(y, { predikat: 'kurang', tanggal: '2026-03-15' });
		const evals = async (qs = '') =>
			(await call(app, `/evaluasi${qs}`, { cookie: admin })).json.data.map(
				(r: { kinerja: { kode: string } }) => r.kinerja.kode
			);
		expect(await evals()).toEqual([y, x]);
		expect(await evals('?predikat=sangat_baik')).toEqual([x]);
		expect(await evals('?dari=2026-03-15&sampai=2026-03-15')).toEqual([y]);
		expect(await evals(`?q=${x}`)).toEqual([x]);
		expect((await call(app, '/evaluasi?predikat=apa', { cookie: admin })).status).toBe(422);
		expect((await call(app, '/evaluasi?dari=2026-02-30', { cookie: admin })).status).toBe(422);
	});

	test('admin membuka lampiran dan menghapus kinerja diterima beserta evaluasi & berkasnya', async () => {
		const { app, admin, peg, a, add, verify, nilaiKinerja } = await setup();
		const kode = await add();
		const form = new FormData();
		form.append('lampiran', new File(['%PDF-1.7\nisi'], 'bukti.pdf'));
		await call(app, `/me/kinerja/${kode}/lampiran`, { cookie: peg, body: form });
		const files = await readdir(join(TEST_STORAGE, 'lampiran'));
		await verify(kode, 'diterima');
		await nilaiKinerja(kode);

		const file = await call(app, `/kinerja/${kode}/lampiran`, { cookie: admin });
		expect(file.status).toBe(200);
		expect(file.headers.get('content-type')).toBe('application/pdf');
		const del = () => call(app, `/kinerja/${kode}`, { method: 'DELETE', cookie: admin });
		expect((await del()).status).toBe(200);
		expect((await del()).status).toBe(404);
		expect(await testDb().select().from(kinerja)).toEqual([]);
		expect(await testDb().select().from(evaluasi)).toEqual([]);
		expect((await readdir(join(TEST_STORAGE, 'lampiran'))).length).toBe(files.length - 1);
		const [log] = await testDb()
			.select()
			.from(auditLogs)
			.where(eq(auditLogs.action, 'kinerja.delete'));
		expect(log?.meta).toEqual({ kode, pegawaiId: a.pegawaiId, status: 'diterima' });
	});
});
