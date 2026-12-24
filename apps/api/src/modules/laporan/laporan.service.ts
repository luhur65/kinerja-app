import { evaluasi, kinerja, pegawai, users, wilayahBinaan, type Database } from '@kinerja/db';
import {
	LAPORAN_MAX_BARIS,
	PREDIKAT,
	STATUS_KINERJA,
	type LaporanCetak,
	type LaporanOpsi,
	type Penandatangan,
	type RekapCetak,
	type RekapItem,
	type StatusKinerja
} from '@kinerja/shared';
import { and, asc, count, eq, gte, lt, or, sql, type SQL } from 'drizzle-orm';
import { AppError } from '../../lib/errors';

export interface LaporanFilter {
	pegawaiId?: number;
	wilayahId?: number;
	status?: StatusKinerja;
	/** Rentang [from, to) */
	from: Date;
	to: Date;
}

export async function opsiLaporan(db: Database): Promise<LaporanOpsi> {
	const [p, wilayah] = await Promise.all([
		db
			.select({ id: pegawai.id, nip: pegawai.nip, nama: pegawai.nama })
			.from(pegawai)
			.innerJoin(users, eq(users.id, pegawai.userId))
			.where(eq(users.role, 'pegawai'))
			.orderBy(asc(pegawai.nama), asc(pegawai.id)),
		db
			.select({ id: wilayahBinaan.id, nama: wilayahBinaan.nama })
			.from(wilayahBinaan)
			.orderBy(asc(wilayahBinaan.nama))
	]);
	return { pegawai: p, wilayah };
}

/** Kepala UPT untuk kolom tanda tangan; hanya diisi bila pimpinan aktifnya tepat satu. */
async function getPimpinan(db: Database): Promise<Penandatangan | null> {
	const rows = await db
		.select({ nama: pegawai.nama, nip: pegawai.nip })
		.from(pegawai)
		.innerJoin(users, eq(users.id, pegawai.userId))
		.where(and(eq(users.role, 'pimpinan'), eq(users.isActive, true)))
		.limit(2);
	return rows.length === 1 ? rows[0]! : null;
}

/** Semua baris laporan untuk dicetak/diexport (LAP-01, LAP-03, LAP-04). */
export async function cetakLaporan(db: Database, filter: LaporanFilter): Promise<LaporanCetak> {
	const conditions: (SQL | undefined)[] = [
		gte(kinerja.tanggal, filter.from),
		lt(kinerja.tanggal, filter.to)
	];
	if (filter.pegawaiId) conditions.push(eq(kinerja.pegawaiId, filter.pegawaiId));
	if (filter.wilayahId) conditions.push(eq(pegawai.wilayahBinaanId, filter.wilayahId));
	if (filter.status) conditions.push(eq(kinerja.status, filter.status));

	const [rows, pimpinan] = await Promise.all([
		db
			.select({
				kode: kinerja.kode,
				tanggal: kinerja.tanggal,
				deskripsiPekerjaan: kinerja.deskripsiPekerjaan,
				hasilPekerjaan: kinerja.hasilPekerjaan,
				status: kinerja.status,
				predikat: evaluasi.predikat,
				pegawai: { id: pegawai.id, nip: pegawai.nip, nama: pegawai.nama },
				wilayahBinaan: wilayahBinaan.nama
			})
			.from(kinerja)
			.innerJoin(pegawai, eq(pegawai.id, kinerja.pegawaiId))
			.leftJoin(wilayahBinaan, eq(wilayahBinaan.id, pegawai.wilayahBinaanId))
			.leftJoin(evaluasi, eq(evaluasi.kinerjaId, kinerja.id))
			.where(and(...conditions))
			.orderBy(asc(pegawai.nama), asc(pegawai.id), asc(kinerja.tanggal), asc(kinerja.id))
			.limit(LAPORAN_MAX_BARIS + 1),
		getPimpinan(db)
	]);
	if (rows.length > LAPORAN_MAX_BARIS) {
		// Jangan diam-diam memotong laporan resmi
		throw new AppError(
			422,
			'TOO_MANY_ROWS',
			`Laporan lebih dari ${LAPORAN_MAX_BARIS} baris. Persempit periode, wilayah, atau pegawai.`
		);
	}
	return {
		baris: rows.map(({ pegawai, wilayahBinaan, tanggal, ...r }) => ({
			...r,
			tanggal: tanggal.toISOString(),
			pegawai: { ...pegawai, wilayahBinaan }
		})),
		pimpinan
	};
}

/**
 * Rekap per pegawai (LAP-02). Pegawai aktif tanpa kinerja tetap muncul (nol), pegawai
 * nonaktif hanya bila punya kinerja di periode itu.
 */
export async function rekapLaporan(
	db: Database,
	filter: Omit<LaporanFilter, 'status'>
): Promise<RekapCetak> {
	const jumlah = (kondisi: SQL) =>
		sql<number>`count(case when ${kondisi} then 1 end)`.mapWith(Number);
	const conditions: (SQL | undefined)[] = [
		or(sql`${kinerja.id} is not null`, and(eq(users.role, 'pegawai'), eq(users.isActive, true)))
	];
	if (filter.pegawaiId) conditions.push(eq(pegawai.id, filter.pegawaiId));
	if (filter.wilayahId) conditions.push(eq(pegawai.wilayahBinaanId, filter.wilayahId));

	const [rows, pimpinan] = await Promise.all([
		db
			.select({
				id: pegawai.id,
				nip: pegawai.nip,
				nama: pegawai.nama,
				wilayahId: pegawai.wilayahBinaanId,
				wilayahBinaan: wilayahBinaan.nama,
				total: count(kinerja.id),
				...(Object.fromEntries([
					...STATUS_KINERJA.map((s) => [s, jumlah(eq(kinerja.status, s))]),
					...PREDIKAT.map((p) => [p, jumlah(eq(evaluasi.predikat, p))])
				]) as Record<(typeof STATUS_KINERJA)[number] | (typeof PREDIKAT)[number], SQL<number>>)
			})
			.from(pegawai)
			.innerJoin(users, eq(users.id, pegawai.userId))
			.leftJoin(wilayahBinaan, eq(wilayahBinaan.id, pegawai.wilayahBinaanId))
			.leftJoin(
				kinerja,
				and(
					eq(kinerja.pegawaiId, pegawai.id),
					gte(kinerja.tanggal, filter.from),
					lt(kinerja.tanggal, filter.to)
				)
			)
			.leftJoin(evaluasi, eq(evaluasi.kinerjaId, kinerja.id))
			.where(and(...conditions))
			.groupBy(pegawai.id, pegawai.nip, pegawai.nama, pegawai.wilayahBinaanId, wilayahBinaan.nama)
			.orderBy(asc(pegawai.nama), asc(pegawai.id)),
		getPimpinan(db)
	]);
	const rekap: RekapItem[] = rows.map((r) => ({
		pegawai: {
			id: r.id,
			nip: r.nip,
			nama: r.nama,
			wilayahId: r.wilayahId,
			wilayahBinaan: r.wilayahBinaan
		},
		total: r.total,
		status: { menunggu: r.menunggu, diterima: r.diterima, ditolak: r.ditolak },
		predikat: {
			sangat_baik: r.sangat_baik,
			baik: r.baik,
			cukup: r.cukup,
			kurang: r.kurang
		}
	}));
	return { rekap, pimpinan };
}
