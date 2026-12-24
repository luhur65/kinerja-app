import { evaluasi, kinerja, pegawai, wilayahBinaan } from '@kinerja/db';
import type { StatusKinerja } from '@kinerja/shared';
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
import { dashboardAdmin, dashboardPegawai, dashboardPimpinan } from './dashboard.service';

const NOW = new Date('2026-03-15T05:00:00Z');

describe.skipIf(!hasTestDb)('dashboard (DSB-01..03)', () => {
	beforeEach(resetDb);

	let seq = 0;
	async function add(
		pegawaiId: number,
		tanggal: string,
		status: StatusKinerja = 'menunggu',
		dievaluasi = false
	) {
		const kode = `KIN-D-${++seq}`;
		const [k] = await testDb()
			.insert(kinerja)
			.values({
				kode,
				pegawaiId,
				tanggal: new Date(tanggal),
				deskripsiPekerjaan: 'x',
				hasilPekerjaan: 'x',
				status
			})
			.$returningId();
		if (dievaluasi) {
			await testDb()
				.insert(evaluasi)
				.values({
					kode: `EVA-D-${seq}`,
					kinerjaId: k!.id,
					tanggal: '2026-03-14',
					predikat: 'baik',
					hasilEvaluasi: 'ok'
				});
		}
		return kode;
	}

	async function setup() {
		const a = await createPegawaiUser('199001012020121001');
		const b = await createPegawaiUser('198505052010012002');
		const c = await createPegawaiUser('198505052010012003');
		const [w] = await testDb()
			.insert(wilayahBinaan)
			.values({ kode: 'WIL-001', nama: 'Medan Kota' })
			.$returningId();
		await testDb()
			.update(pegawai)
			.set({ wilayahBinaanId: w!.id })
			.where(eq(pegawai.id, b.pegawaiId));
		const a1 = await add(a.pegawaiId, '2026-02-28T17:00:00Z', 'diterima', true); // 1 Mar WIB
		const a2 = await add(a.pegawaiId, '2026-03-10T02:00:00Z', 'ditolak');
		const a3 = await add(a.pegawaiId, '2026-03-11T02:00:00Z', 'ditolak');
		const b1 = await add(b.pegawaiId, '2026-03-05T02:00:00Z', 'diterima');
		const b2 = await add(b.pegawaiId, '2026-03-06T02:00:00Z', 'diterima');
		const feb = await add(b.pegawaiId, '2026-02-28T16:59:00Z'); // 28 Feb WIB
		await add(b.pegawaiId, '2025-04-01T02:00:00Z', 'diterima', true);
		await add(b.pegawaiId, '2025-03-31T02:00:00Z', 'diterima', true); // di luar 12 bulan
		return { a, b, c, w: w!.id, a1, a2, a3, b1, b2, feb };
	}

	test('tiap peran mendapat isinya sendiri; tanpa login → 401', async () => {
		const app = makeApp();
		await createUser({ kode: 'adm', password: 'admin-pass-1', role: 'admin' });
		await createPegawaiUser('199001012020121001');
		await createPegawaiUser('197501012000032001', 'pimpinan');
		for (const [kode, pass, role] of [
			['adm', 'admin-pass-1', 'admin'],
			['199001012020121001', 'pegawai-pass-1', 'pegawai'],
			['197501012000032001', 'pegawai-pass-1', 'pimpinan']
		] as const) {
			const { cookie } = await loginAs(app, kode, pass);
			// parameter peran tidak berpengaruh
			const res = await call(app, '/dashboard?role=admin', { cookie });
			expect(res.status).toBe(200);
			expect(res.json.role).toBe(role);
		}
		expect((await call(app, '/dashboard')).status).toBe(401);
	});

	test('admin: jumlah dan antrean terlama', async () => {
		const { feb } = await setup();
		await createPegawaiUser('197501012000032001', 'pimpinan'); // tidak dihitung
		const d = await dashboardAdmin(testDb(), NOW);
		expect(d).toMatchObject({ pegawaiAktif: 3, menunggu: 1, bulanIni: 5, belumDievaluasi: 4 });
		expect(d.antrean.map((k) => k.kode)).toEqual([feb]);
	});

	test('pegawai: hanya miliknya, batas bulan WIB', async () => {
		const { a, a1, a2, a3 } = await setup();
		const d = await dashboardPegawai(testDb(), { ...a, ip: '' }, NOW);
		expect(d.status).toEqual({ menunggu: 0, diterima: 1, ditolak: 2 });
		expect(d.terakhir.map((k) => k.kode)).toEqual([a3, a2, a1]);
		expect(d.evaluasi.map((e) => e.kinerjaKode)).toEqual([a1]);
	});

	test('pimpinan: tren 12 bulan, wilayah, peringkat', async () => {
		const { a, b, w } = await setup();
		const d = await dashboardPimpinan(testDb(), NOW);
		expect(d.tren).toHaveLength(12);
		expect(d.tren[0]).toMatchObject({ tahun: 2025, bulan: 4, total: 1 });
		expect(d.tren[10]).toMatchObject({ tahun: 2026, bulan: 2, total: 1 });
		expect(d.tren[11]).toEqual({
			tahun: 2026,
			bulan: 3,
			total: 5,
			status: { menunggu: 0, diterima: 3, ditolak: 2 }
		});
		expect(d.tren.reduce((n, t) => n + t.total, 0)).toBe(7);
		expect(d).toMatchObject({ total: 5, menunggu: 0, pegawai: 3, belumInput: 1 });
		expect(d.wilayah.map((x) => [x.id, x.pegawai, x.total])).toEqual([
			[null, 2, 3],
			[w, 1, 2]
		]);
		// B di atas A: diterima lebih banyak walau totalnya lebih sedikit
		expect(d.peringkat.map((p) => [p.pegawai.id, p.diterima, p.total])).toEqual([
			[b.pegawaiId, 2, 2],
			[a.pegawaiId, 1, 3]
		]);
	});

	test('tren melewati pergantian tahun dengan benar', async () => {
		const d = await dashboardPimpinan(testDb(), new Date('2026-12-31T18:00:00Z')); // 1 Jan 2027 WIB
		expect(d.periode).toEqual({ bulan: 1, tahun: 2027 });
		expect(d.tren.map((t) => `${t.tahun}-${t.bulan}`)).toEqual([
			...Array.from({ length: 11 }, (_, i) => `2026-${i + 2}`),
			'2027-1'
		]);
		expect(d.peringkat).toEqual([]);
	});
});
