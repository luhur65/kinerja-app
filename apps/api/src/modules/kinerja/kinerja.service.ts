import { evaluasi, kinerja, pegawai, wilayahBinaan, type Database } from '@kinerja/db';
import {
	ALASAN_MAX,
	STATUS_KINERJA_LABEL,
	canTransition,
	pageOffset,
	type AuditAction,
	type FilterKinerja,
	type KinerjaAdminDetail,
	type KinerjaAdminListItem,
	type Paginated,
	type StatusKinerja,
	type VerifikasiInput
} from '@kinerja/shared';
import { and, asc, count, desc, eq, gte, isNull, like, lt, ne, or, type SQL } from 'drizzle-orm';
import { conflict, notFound } from '../../lib/errors';
import type { FileStorage } from '../../lib/file-storage';
import { FormReader } from '../../lib/form-reader';
import { containsPattern } from '../../lib/sql';
import { logAudit } from '../audit/audit.service';
import { toKinerjaDetail } from './kinerja.mapper';

/** Pengelolaan kinerja semua pegawai; hanya dipanggil dari route admin (dan pimpinan untuk membaca). */
export interface Actor {
	userId: number;
	ip: string;
}

export type Tx = Parameters<Parameters<Database['transaction']>[0]>[0];

const missing = () => notFound('Kinerja tidak ditemukan');

export interface KinerjaQuery {
	page: number;
	pageSize: number;
	q?: string;
	wilayahId?: number;
	pegawaiId?: number;
	filter: FilterKinerja;
	/** Rentang [from, to) */
	from?: Date;
	to?: Date;
}

function filterCondition(filter: FilterKinerja): SQL | undefined {
	if (filter === 'semua') return undefined;
	if (filter === 'belum_dievaluasi')
		return and(ne(kinerja.status, 'menunggu'), isNull(evaluasi.id));
	return eq(kinerja.status, filter);
}

export async function listKinerja(
	db: Database,
	query: KinerjaQuery
): Promise<Paginated<KinerjaAdminListItem>> {
	const conditions: (SQL | undefined)[] = [filterCondition(query.filter)];
	if (query.wilayahId) conditions.push(eq(pegawai.wilayahBinaanId, query.wilayahId));
	if (query.pegawaiId) conditions.push(eq(kinerja.pegawaiId, query.pegawaiId));
	if (query.from) conditions.push(gte(kinerja.tanggal, query.from));
	if (query.to) conditions.push(lt(kinerja.tanggal, query.to));
	if (query.q) {
		const pattern = containsPattern(query.q);
		conditions.push(
			or(
				like(pegawai.nama, pattern),
				like(pegawai.nip, pattern),
				like(kinerja.kode, pattern),
				like(kinerja.deskripsiPekerjaan, pattern)
			)
		);
	}
	const where = and(...conditions);
	// Antrean kerja admin: yang paling lama menunggu didahulukan
	const order = query.filter === 'menunggu' || query.filter === 'belum_dievaluasi' ? asc : desc;

	const [rows, [totalRow]] = await Promise.all([
		db
			.select({
				kode: kinerja.kode,
				tanggal: kinerja.tanggal,
				deskripsiPekerjaan: kinerja.deskripsiPekerjaan,
				status: kinerja.status,
				lampiranPath: kinerja.lampiranPath,
				predikat: evaluasi.predikat,
				pegawai: {
					id: pegawai.id,
					nip: pegawai.nip,
					nama: pegawai.nama
				},
				wilayahBinaan: wilayahBinaan.nama
			})
			.from(kinerja)
			.innerJoin(pegawai, eq(pegawai.id, kinerja.pegawaiId))
			.leftJoin(wilayahBinaan, eq(wilayahBinaan.id, pegawai.wilayahBinaanId))
			.leftJoin(evaluasi, eq(evaluasi.kinerjaId, kinerja.id))
			.where(where)
			.orderBy(order(kinerja.tanggal), order(kinerja.id))
			.limit(query.pageSize)
			.offset(pageOffset(query.page, query.pageSize)),
		db
			.select({ total: count() })
			.from(kinerja)
			.innerJoin(pegawai, eq(pegawai.id, kinerja.pegawaiId))
			.leftJoin(evaluasi, eq(evaluasi.kinerjaId, kinerja.id))
			.where(where)
	]);
	return {
		data: rows.map(({ lampiranPath, tanggal, pegawai, wilayahBinaan, ...r }) => ({
			...r,
			tanggal: tanggal.toISOString(),
			adaLampiran: lampiranPath !== null,
			pegawai: { ...pegawai, wilayahBinaan }
		})),
		meta: { page: query.page, pageSize: query.pageSize, total: totalRow?.total ?? 0 }
	};
}

type Isi = Pick<
	typeof kinerja.$inferSelect,
	'tanggal' | 'deskripsiPekerjaan' | 'hasilPekerjaan' | 'keterangan' | 'lampiranPath'
>;

/** Sidik isi kinerja; nama berkas lampiran acak sehingga ikut berubah saat diganti. */
const versiOf = (k: Isi): string =>
	new Bun.CryptoHasher('sha256')
		.update(
			JSON.stringify([
				k.tanggal.getTime(),
				k.deskripsiPekerjaan,
				k.hasilPekerjaan,
				k.keterangan,
				k.lampiranPath
			])
		)
		.digest('hex')
		.slice(0, 32);

export async function getKinerja(db: Database, kode: string): Promise<KinerjaAdminDetail> {
	const akun = { columns: { kodePegawai: true } } as const;
	const row = await db.query.kinerja.findFirst({
		where: eq(kinerja.kode, kode),
		with: {
			evaluasi: { with: { evaluator: akun } },
			verifier: akun,
			pegawai: {
				columns: { id: true, nip: true, nama: true },
				with: { wilayahBinaan: { columns: { nama: true } } }
			}
		}
	});
	if (!row) throw missing();
	return {
		...toKinerjaDetail(row),
		pegawai: { ...row.pegawai, wilayahBinaan: row.pegawai.wilayahBinaan?.nama ?? null },
		verifier: row.verifier?.kodePegawai ?? null,
		evaluator: row.evaluasi?.evaluator?.kodePegawai ?? null,
		versi: versiOf(row)
	};
}

/** Kunci baris kinerja sampai transaksi selesai; semua perubahan status & evaluasi lewat sini. */
export async function lockKinerja(tx: Tx, kode: string) {
	const [row] = await tx.select().from(kinerja).where(eq(kinerja.kode, kode)).for('update');
	if (!row) throw missing();
	return row;
}

function parseVerifikasi(input: VerifikasiInput): {
	status: Exclude<StatusKinerja, 'menunggu'>;
	alasan: string | null;
} {
	const r = new FormReader(input);
	const status = r.requiredChoice('status', 'Keputusan', ['diterima', 'ditolak'] as const);
	const alasan =
		status === 'ditolak' ? r.requiredText('alasan', 'Alasan penolakan', ALASAN_MAX) : null;
	r.done();
	return { status, alasan };
}

/** Terima atau tolak kinerja yang menunggu (VER-02..04, PRD §6.1). */
export async function verifikasiKinerja(
	db: Database,
	actor: Actor,
	kode: string,
	input: VerifikasiInput
): Promise<KinerjaAdminDetail> {
	const { status, alasan } = parseVerifikasi(input);
	const id = await db.transaction(async (tx) => {
		const row = await lockKinerja(tx, kode);
		if (!canTransition(row.status, status, 'admin')) {
			throw conflict(`Kinerja ini sudah berstatus "${STATUS_KINERJA_LABEL[row.status]}"`);
		}
		if (versiOf(row) !== input.versi) {
			throw conflict('Isi kinerja baru saja diubah pegawai. Periksa kembali sebelum memutuskan.');
		}
		await tx
			.update(kinerja)
			.set({
				status,
				alasanPenolakan: alasan,
				verifiedBy: actor.userId,
				verifiedAt: new Date()
			})
			.where(eq(kinerja.id, row.id));
		return row.id;
	});
	await auditKinerja(
		db,
		actor,
		status === 'diterima' ? 'kinerja.accept' : 'kinerja.reject',
		id,
		kode
	);
	return getKinerja(db, kode);
}

/** Admin boleh menghapus kinerja berstatus apa pun (PRD §6.1); evaluasinya ikut terhapus. */
export async function deleteKinerja(
	db: Database,
	storage: FileStorage,
	actor: Actor,
	kode: string
): Promise<{ ok: true }> {
	const row = await db.transaction(async (tx) => {
		const locked = await lockKinerja(tx, kode);
		await tx.delete(kinerja).where(eq(kinerja.id, locked.id));
		return locked;
	});
	if (row.lampiranPath) await storage.remove(row.lampiranPath);
	await auditKinerja(db, actor, 'kinerja.delete', row.id, kode, {
		pegawaiId: row.pegawaiId,
		status: row.status
	});
	return { ok: true };
}

export async function lampiranKinerja(
	db: Database,
	storage: FileStorage,
	kode: string
): Promise<Response> {
	const row = await db.query.kinerja.findFirst({
		columns: { lampiranPath: true },
		where: eq(kinerja.kode, kode)
	});
	const response = row?.lampiranPath ? await storage.respond(row.lampiranPath, kode) : null;
	if (!response) throw notFound('Lampiran tidak ditemukan');
	return response;
}

const auditKinerja = (
	db: Database,
	actor: Actor,
	action: AuditAction,
	id: number,
	kode: string,
	extra: Record<string, unknown> = {}
) =>
	logAudit(db, {
		userId: actor.userId,
		action,
		entity: 'kinerja',
		entityId: id,
		meta: { kode, ...extra },
		ip: actor.ip
	});
