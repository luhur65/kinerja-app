import { evaluasi, kinerja, users, type Database } from '@kinerja/db';
import {
	toWib,
	wibRange,
	type DashboardAdmin,
	type DashboardPegawai,
	type DashboardPeriode,
	type DashboardPimpinan,
	type RekapWilayah,
	type StatusKinerja,
	type TrenBulan
} from '@kinerja/shared';
import { and, count, desc, eq, gte, isNull, lt, ne, sql } from 'drizzle-orm';
import { listKinerja } from '../kinerja/kinerja.service';
import { listMyKinerja, type Owner } from '../kinerja/my-kinerja.service';
import { rekapLaporan } from '../laporan/laporan.service';

const JUMLAH_TERBARU = 5;
const JUMLAH_PERINGKAT = 10;

const nol = (): Record<StatusKinerja, number> => ({ menunggu: 0, diterima: 0, ditolak: 0 });

/** Bulan berjalan dalam WIB. */
function periodeOf(now: Date): DashboardPeriode {
	const [tahun, bulan] = toWib(now).tanggal.split('-').map(Number) as [number, number];
	return { bulan, tahun };
}

export async function dashboardAdmin(db: Database, now = new Date()): Promise<DashboardAdmin> {
	const periode = periodeOf(now);
	const { from, to } = wibRange(periode.tahun, periode.bulan);
	const [[aktif], [bulanIni], [belum], antrean] = await Promise.all([
		db
			.select({ n: count() })
			.from(users)
			.where(and(eq(users.role, 'pegawai'), eq(users.isActive, true))),
		db
			.select({ n: count() })
			.from(kinerja)
			.where(and(gte(kinerja.tanggal, from), lt(kinerja.tanggal, to))),
		db
			.select({ n: count() })
			.from(kinerja)
			.leftJoin(evaluasi, eq(evaluasi.kinerjaId, kinerja.id))
			.where(and(ne(kinerja.status, 'menunggu'), isNull(evaluasi.id))),
		listKinerja(db, { page: 1, pageSize: JUMLAH_TERBARU, filter: 'menunggu' })
	]);
	return {
		role: 'admin',
		periode,
		pegawaiAktif: aktif?.n ?? 0,
		menunggu: antrean.meta.total,
		bulanIni: bulanIni?.n ?? 0,
		belumDievaluasi: belum?.n ?? 0,
		antrean: antrean.data
	};
}

export async function dashboardPegawai(
	db: Database,
	owner: Owner,
	now = new Date()
): Promise<DashboardPegawai> {
	const periode = periodeOf(now);
	const { from, to } = wibRange(periode.tahun, periode.bulan);
	const [perStatus, terakhir, terbaru] = await Promise.all([
		db
			.select({ status: kinerja.status, n: count() })
			.from(kinerja)
			.where(
				and(
					eq(kinerja.pegawaiId, owner.pegawaiId),
					gte(kinerja.tanggal, from),
					lt(kinerja.tanggal, to)
				)
			)
			.groupBy(kinerja.status),
		listMyKinerja(db, owner, { page: 1, pageSize: JUMLAH_TERBARU }),
		db
			.select({
				kinerjaKode: kinerja.kode,
				tanggal: evaluasi.tanggal,
				predikat: evaluasi.predikat,
				hasilEvaluasi: evaluasi.hasilEvaluasi
			})
			.from(evaluasi)
			.innerJoin(kinerja, eq(kinerja.id, evaluasi.kinerjaId))
			.where(eq(kinerja.pegawaiId, owner.pegawaiId))
			.orderBy(desc(evaluasi.tanggal), desc(evaluasi.id))
			.limit(3)
	]);
	const status = nol();
	for (const r of perStatus) status[r.status] = r.n;
	return { role: 'pegawai', periode, status, terakhir: terakhir.data, evaluasi: terbaru };
}

async function tren12Bulan(db: Database, { bulan, tahun }: DashboardPeriode): Promise<TrenBulan[]> {
	const hasil: TrenBulan[] = Array.from({ length: 12 }, (_, i) => {
		const n = tahun * 12 + (bulan - 1) - (11 - i);
		return { tahun: Math.floor(n / 12), bulan: (n % 12) + 1, total: 0, status: nol() };
	});
	// Kolom disimpan UTC; geser ke WIB agar batas bulannya sama dengan laporan
	const ym = sql<string>`date_format(date_add(${kinerja.tanggal}, interval 7 hour), '%Y-%m')`;
	const rows = await db
		.select({ ym, status: kinerja.status, n: count() })
		.from(kinerja)
		.where(
			and(
				gte(kinerja.tanggal, wibRange(hasil[0]!.tahun, hasil[0]!.bulan).from),
				lt(kinerja.tanggal, wibRange(tahun, bulan).to)
			)
		)
		.groupBy(ym, kinerja.status);
	for (const r of rows) {
		const [y, m] = r.ym.split('-').map(Number);
		const item = hasil.find((h) => h.tahun === y && h.bulan === m);
		if (!item) continue;
		item.status[r.status] = r.n;
		item.total += r.n;
	}
	return hasil;
}

export async function dashboardPimpinan(
	db: Database,
	now = new Date()
): Promise<DashboardPimpinan> {
	const periode = periodeOf(now);
	// Rekap yang sama dengan halaman laporan, agar angkanya tidak pernah berbeda
	const [tren, { rekap }] = await Promise.all([
		tren12Bulan(db, periode),
		rekapLaporan(db, wibRange(periode.tahun, periode.bulan))
	]);

	const wilayah = new Map<string | null, RekapWilayah>();
	for (const r of rekap) {
		const { wilayahBinaan: nama, wilayahId: id } = r.pegawai;
		const w = wilayah.get(nama) ?? { id, nama, pegawai: 0, total: 0, status: nol() };
		wilayah.set(nama, w);
		w.pegawai++;
		w.total += r.total;
		for (const s of ['menunggu', 'diterima', 'ditolak'] as const) w.status[s] += r.status[s];
	}
	return {
		role: 'pimpinan',
		periode,
		tren,
		total: rekap.reduce((n, r) => n + r.total, 0),
		menunggu: rekap.reduce((n, r) => n + r.status.menunggu, 0),
		pegawai: rekap.length,
		belumInput: rekap.filter((r) => r.total === 0).length,
		wilayah: [...wilayah.values()].sort((a, b) => b.total - a.total),
		peringkat: rekap
			.filter((r) => r.total > 0)
			.sort((a, b) => b.status.diterima - a.status.diterima || b.total - a.total)
			.slice(0, JUMLAH_PERINGKAT)
			.map((r) => ({ pegawai: r.pegawai, diterima: r.status.diterima, total: r.total }))
	};
}
