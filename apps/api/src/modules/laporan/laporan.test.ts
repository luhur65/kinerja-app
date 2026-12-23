import { evaluasi, kinerja, pegawai, users, wilayahBinaan } from '@kinerja/db';
import {
	LAPORAN_MAX_BARIS,
	type LaporanBaris,
	type Predikat,
	type RekapItem,
	type StatusKinerja
} from '@kinerja/shared';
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
	testDb
} from '../../../test/helpers';

const NIP_A = '199001012020121001';
const NIP_B = '198505052010012002';
const NIP_P = '197501012000032001';

describe.skipIf(!hasTestDb)('laporan (LAP-01..04)', () => {
	beforeEach(resetDb);

	let seq = 0;
	async function add(
		pegawaiId: number,
		tanggal: string,
		status: StatusKinerja = 'menunggu',
		predikat?: Predikat
	): Promise<string> {
		const kode = `KIN-T-${++seq}`;
		const [k] = await testDb()
			.insert(kinerja)
			.values({
				kode,
				pegawaiId,
				tanggal: new Date(tanggal),
				deskripsiPekerjaan: `Kerja ${kode}`,
				hasilPekerjaan: 'Hasil',
				status
			})
			.$returningId();
		if (predikat) {
			await testDb()
				.insert(evaluasi)
				.values({
					kode: `EVA-T-${seq}`,
					kinerjaId: k!.id,
					tanggal: '2026-03-31',
					predikat,
					hasilEvaluasi: 'ok'
				});
		}
		return kode;
	}

	async function setup() {
		const app = makeApp();
		await createUser({ kode: 'adm', password: 'admin-pass-1', role: 'admin' });
		const a = await createPegawaiUser(NIP_A);
		const b = await createPegawaiUser(NIP_B);
		await createPegawaiUser(NIP_P, 'pimpinan');
		const [w] = await testDb()
			.insert(wilayahBinaan)
			.values({ kode: 'WIL-001', nama: 'Medan Kota' })
			.$returningId();
		await testDb()
			.update(pegawai)
			.set({ wilayahBinaanId: w!.id })
			.where(eq(pegawai.id, b.pegawaiId));
		const admin = (await loginAs(app, 'adm', 'admin-pass-1')).cookie;
		const pim = (await loginAs(app, NIP_P, 'pegawai-pass-1')).cookie;
		const pegA = (await loginAs(app, NIP_A, 'pegawai-pass-1')).cookie;
		const get = async (path: string, cookie = pim) => (await call(app, path, { cookie })).json;
		const cetak = async (qs: string) =>
			((await get(`/laporan/cetak${qs}`)).baris as LaporanBaris[]).map((r) => r.kode);
		return { app, a, b, w: w!.id, admin, pim, pegA, get, cetak };
	}

	test('RBAC: admin & pimpinan boleh, pegawai hanya laporannya sendiri', async () => {
		const { app, a, b, admin, pim, pegA } = await setup();
		for (const path of ['/laporan', '/laporan/opsi', '/laporan/rekap', '/laporan/cetak']) {
			expect((await call(app, path, { cookie: admin })).status).toBe(200);
			expect((await call(app, path, { cookie: pim })).status).toBe(200);
			expect((await call(app, path, { cookie: pegA })).status).toBe(403);
			expect((await call(app, path)).status).toBe(401);
		}
		expect((await call(app, '/me/laporan', { cookie: admin })).status).toBe(403);
		expect((await call(app, '/me/laporan', { cookie: pim })).status).toBe(403);

		const mine = await add(a.pegawaiId, '2026-03-10T02:00:00Z');
		await add(b.pegawaiId, '2026-03-10T02:00:00Z');
		// parameter pegawai diabaikan: identitas selalu dari sesi
		const res = await call(app, `/me/laporan?tahun=2026&bulan=3&pegawai=${b.pegawaiId}`, {
			cookie: pegA
		});
		expect(res.json.baris.map((r: LaporanBaris) => r.kode)).toEqual([mine]);
	});

	test('saringan: batas bulan WIB, tahun, wilayah, pegawai, status; urut per pegawai', async () => {
		const { app, a, b, w, pim, get, cetak } = await setup();
		const awal = await add(a.pegawaiId, '2026-02-28T17:00:00Z', 'diterima'); // 1 Mar 00.00 WIB
		const feb = await add(a.pegawaiId, '2026-02-28T16:59:00Z'); // 28 Feb 23.59 WIB
		const b1 = await add(b.pegawaiId, '2026-03-05T01:00:00Z', 'ditolak');
		await add(a.pegawaiId, '2025-03-05T01:00:00Z');

		// nama: "Pegawai 001" (A) lalu "Pegawai 002" (B)
		expect(await cetak('?tahun=2026&bulan=3')).toEqual([awal, b1]);
		expect(await cetak('?tahun=2026')).toEqual([feb, awal, b1]);
		expect(await cetak(`?tahun=2026&wilayah=${w}`)).toEqual([b1]);
		expect(await cetak(`?tahun=2026&pegawai=${a.pegawaiId}`)).toEqual([feb, awal]);
		expect(await cetak('?tahun=2026&status=ditolak')).toEqual([b1]);

		const layar = await get(`/laporan?tahun=2026&pegawai=${a.pegawaiId}&pageSize=1`);
		expect(layar.meta.total).toBe(2);
		expect(layar.data).toHaveLength(1);
		for (const qs of ['?status=apa', '?bulan=13', '?tahun=1999', '?pegawai=x']) {
			expect((await call(app, `/laporan/cetak${qs}`, { cookie: pim })).status).toBe(422);
		}
	});

	test('rekap: jumlah per status & predikat; pegawai tanpa kinerja tetap muncul', async () => {
		const { a, b, w, get } = await setup();
		await add(a.pegawaiId, '2026-03-01T03:00:00Z', 'diterima', 'baik');
		await add(a.pegawaiId, '2026-03-02T03:00:00Z', 'diterima', 'baik');
		await add(a.pegawaiId, '2026-03-03T03:00:00Z', 'ditolak', 'kurang');
		await add(a.pegawaiId, '2026-03-04T03:00:00Z');
		await add(a.pegawaiId, '2026-04-04T03:00:00Z');
		const rekap = async (qs: string) => (await get(`/laporan/rekap${qs}`)).rekap as RekapItem[];

		const maret = await rekap('?tahun=2026&bulan=3');
		expect(maret.map((r) => [r.pegawai.nip, r.total])).toEqual([
			[NIP_A, 4],
			[NIP_B, 0]
		]);
		expect(maret[0]).toMatchObject({
			status: { menunggu: 1, diterima: 2, ditolak: 1 },
			predikat: { sangat_baik: 0, baik: 2, cukup: 0, kurang: 1 }
		});
		expect((await rekap(`?tahun=2026&wilayah=${w}`)).map((r) => r.pegawai.id)).toEqual([
			b.pegawaiId
		]);

		// Nonaktif: hilang bila tanpa kinerja, tetap ada bila punya
		await testDb().update(users).set({ isActive: false }).where(eq(users.role, 'pegawai'));
		expect((await rekap('?tahun=2026&bulan=3')).map((r) => r.pegawai.nip)).toEqual([NIP_A]);
	});

	test('penandatangan hanya bila pimpinan aktif tepat satu', async () => {
		const { get } = await setup();
		expect((await get('/laporan/cetak')).pimpinan).toEqual({ nama: 'Pegawai 001', nip: NIP_P });
		await createPegawaiUser('197001011999031009', 'pimpinan');
		expect((await get('/laporan/rekap')).pimpinan).toBeNull();
	});

	test('lebih dari batas baris → 422, bukan laporan terpotong', async () => {
		const { app, a, pim } = await setup();
		await testDb()
			.insert(kinerja)
			.values(
				Array.from({ length: LAPORAN_MAX_BARIS + 1 }, (_, i) => ({
					kode: `KIN-X-${i}`,
					pegawaiId: a.pegawaiId,
					tanggal: new Date('2026-05-05T02:00:00Z'),
					deskripsiPekerjaan: 'x',
					hasilPekerjaan: 'x'
				}))
			);
		const res = await call(app, '/laporan/cetak?tahun=2026', { cookie: pim });
		expect(res.status).toBe(422);
		expect(res.json.error.code).toBe('TOO_MANY_ROWS');
		await testDb().delete(kinerja).where(eq(kinerja.kode, 'KIN-X-0'));
		const ok = await call(app, '/laporan/cetak?tahun=2026', { cookie: pim });
		expect(ok.json.baris).toHaveLength(LAPORAN_MAX_BARIS);
	});
});
