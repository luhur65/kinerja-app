import { evaluasi, kinerja, type Database } from '@kinerja/db';
import {
	STATUS_KINERJA_LABEL,
	canTransition,
	isKinerjaEditableByPegawai,
	pageOffset,
	toWib,
	wibRange,
	type AuditAction,
	type KinerjaDetail,
	type KinerjaInput,
	type KinerjaListItem,
	type Paginated,
	type StatusKinerja
} from '@kinerja/shared';
import { and, count, desc, eq, gte, like, lt, or, type SQL } from 'drizzle-orm';
import { conflict, notFound } from '../../lib/errors';
import type { FileStorage } from '../../lib/file-storage';
import { containsPattern } from '../../lib/sql';
import { logAudit } from '../audit/audit.service';
import { parseKinerja } from './kinerja.input';

/** Pemilik kinerja; semua query di modul ini WAJIB disaring dengan `pegawaiId` (SEC-02). */
export interface Owner {
	pegawaiId: number;
	userId: number;
	ip: string;
}

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0];

const owned = (owner: Owner, kode: string) =>
	and(eq(kinerja.kode, kode), eq(kinerja.pegawaiId, owner.pegawaiId));

const missing = () => notFound('Kinerja tidak ditemukan');

export async function listMyKinerja(
	db: Database,
	owner: Owner,
	query: {
		page: number;
		pageSize: number;
		q?: string;
		bulan?: number;
		tahun?: number;
		status?: StatusKinerja;
	}
): Promise<Paginated<KinerjaListItem>> {
	const conditions: (SQL | undefined)[] = [eq(kinerja.pegawaiId, owner.pegawaiId)];
	if (query.status) conditions.push(eq(kinerja.status, query.status));
	if (query.tahun || query.bulan) {
		// Bulan tanpa tahun berarti tahun berjalan
		const tahun = query.tahun ?? Number(toWib(new Date()).tanggal.slice(0, 4));
		const { from, to } = wibRange(tahun, query.bulan);
		conditions.push(gte(kinerja.tanggal, from), lt(kinerja.tanggal, to));
	}
	if (query.q) {
		const pattern = containsPattern(query.q);
		conditions.push(
			or(
				like(kinerja.deskripsiPekerjaan, pattern),
				like(kinerja.hasilPekerjaan, pattern),
				like(kinerja.kode, pattern)
			)
		);
	}
	const where = and(...conditions);

	const [rows, [totalRow]] = await Promise.all([
		db
			.select({
				kode: kinerja.kode,
				tanggal: kinerja.tanggal,
				deskripsiPekerjaan: kinerja.deskripsiPekerjaan,
				status: kinerja.status,
				lampiranPath: kinerja.lampiranPath,
				predikat: evaluasi.predikat
			})
			.from(kinerja)
			.leftJoin(evaluasi, eq(evaluasi.kinerjaId, kinerja.id))
			.where(where)
			.orderBy(desc(kinerja.tanggal), desc(kinerja.id))
			.limit(query.pageSize)
			.offset(pageOffset(query.page, query.pageSize)),
		db.select({ total: count() }).from(kinerja).where(where)
	]);
	return {
		data: rows.map(({ lampiranPath, tanggal, ...r }) => ({
			...r,
			tanggal: tanggal.toISOString(),
			adaLampiran: lampiranPath !== null
		})),
		meta: { page: query.page, pageSize: query.pageSize, total: totalRow?.total ?? 0 }
	};
}

export async function getMyKinerja(
	db: Database,
	owner: Owner,
	kode: string
): Promise<KinerjaDetail> {
	const row = await db.query.kinerja.findFirst({
		where: owned(owner, kode),
		with: { evaluasi: true }
	});
	if (!row) throw missing();
	return {
		kode: row.kode,
		tanggal: row.tanggal.toISOString(),
		deskripsiPekerjaan: row.deskripsiPekerjaan,
		hasilPekerjaan: row.hasilPekerjaan,
		keterangan: row.keterangan,
		status: row.status,
		alasanPenolakan: row.alasanPenolakan,
		verifiedAt: row.verifiedAt?.toISOString() ?? null,
		lampiran: row.lampiranPath?.split('.').pop() ?? null,
		evaluasi: row.evaluasi
			? {
					kode: row.evaluasi.kode,
					tanggal: row.evaluasi.tanggal,
					predikat: row.evaluasi.predikat,
					hasilEvaluasi: row.evaluasi.hasilEvaluasi,
					keterangan: row.evaluasi.keterangan
				}
			: null
	};
}

export async function createKinerja(
	db: Database,
	owner: Owner,
	input: KinerjaInput
): Promise<{ kode: string }> {
	const values = parseKinerja(input);
	const kode = await db.transaction(async (tx) => {
		// Nomor kode memakai ID baris: selalu unik walau banyak pegawai menyimpan bersamaan
		const [res] = await tx
			.insert(kinerja)
			.values({
				...values,
				kode: `tmp-${crypto.randomUUID().slice(0, 13)}`,
				pegawaiId: owner.pegawaiId
			})
			.$returningId();
		const bulan = toWib(new Date()).tanggal.slice(0, 7).replace('-', '');
		const kode = `KIN-${bulan}-${String(res!.id).padStart(6, '0')}`;
		await tx.update(kinerja).set({ kode }).where(eq(kinerja.id, res!.id));
		return kode;
	});
	return { kode };
}

interface Locked {
	id: number;
	status: StatusKinerja;
	lampiranPath: string | null;
}

/** Kunci baris sampai transaksi selesai, agar tidak berubah bersamaan dengan verifikasi admin. */
async function lockEditable(tx: Tx, owner: Owner, kode: string): Promise<Locked> {
	const [row] = await tx
		.select({ id: kinerja.id, status: kinerja.status, lampiranPath: kinerja.lampiranPath })
		.from(kinerja)
		.where(owned(owner, kode))
		.for('update');
	if (!row) throw missing();
	if (!isKinerjaEditableByPegawai(row.status)) {
		throw conflict(
			`Kinerja berstatus "${STATUS_KINERJA_LABEL[row.status]}" tidak bisa diubah atau dihapus`
		);
	}
	return row;
}

/**
 * Ubah kinerja. Bila sebelumnya ditolak, perubahan apa pun mengajukannya ulang:
 * status kembali `menunggu`, hasil verifikasi & evaluasi lama dihapus (KIN-05, PRD §6.1).
 */
async function editKinerja(
	db: Database,
	owner: Owner,
	kode: string,
	changes: Partial<ReturnType<typeof parseKinerja>> & { lampiranPath?: string | null }
): Promise<Locked> {
	const before = await db.transaction(async (tx) => {
		const row = await lockEditable(tx, owner, kode);
		const resubmit = canTransition(row.status, 'menunggu', 'pegawai');
		if (resubmit) await tx.delete(evaluasi).where(eq(evaluasi.kinerjaId, row.id));
		await tx
			.update(kinerja)
			.set({
				...changes,
				...(resubmit && {
					status: 'menunggu' as const,
					alasanPenolakan: null,
					verifiedBy: null,
					verifiedAt: null
				})
			})
			.where(eq(kinerja.id, row.id));
		return row;
	});
	if (before.status === 'ditolak') await audit(db, owner, 'kinerja.resubmit', before.id, kode);
	return before;
}

export async function updateMyKinerja(
	db: Database,
	owner: Owner,
	kode: string,
	input: KinerjaInput
): Promise<KinerjaDetail> {
	// Cek kepemilikan dulu agar milik orang lain selalu 404, bukan error validasi
	await getMyKinerja(db, owner, kode);
	await editKinerja(db, owner, kode, parseKinerja(input));
	return getMyKinerja(db, owner, kode);
}

export async function deleteMyKinerja(
	db: Database,
	storage: FileStorage,
	owner: Owner,
	kode: string
): Promise<{ ok: true }> {
	const row = await db.transaction(async (tx) => {
		const locked = await lockEditable(tx, owner, kode);
		await tx.delete(kinerja).where(eq(kinerja.id, locked.id));
		return locked;
	});
	if (row.lampiranPath) await storage.remove(row.lampiranPath);
	await audit(db, owner, 'kinerja.delete', row.id, kode);
	return { ok: true };
}

export async function setLampiran(
	db: Database,
	storage: FileStorage,
	owner: Owner,
	kode: string,
	file: File
): Promise<KinerjaDetail> {
	await getMyKinerja(db, owner, kode);
	const name = await storage.save(file);
	let before: Locked;
	try {
		before = await editKinerja(db, owner, kode, { lampiranPath: name });
	} catch (error) {
		await storage.remove(name);
		throw error;
	}
	if (before.lampiranPath) await storage.remove(before.lampiranPath);
	return getMyKinerja(db, owner, kode);
}

export async function removeLampiran(
	db: Database,
	storage: FileStorage,
	owner: Owner,
	kode: string
): Promise<KinerjaDetail> {
	const before = await editKinerja(db, owner, kode, { lampiranPath: null });
	if (before.lampiranPath) await storage.remove(before.lampiranPath);
	return getMyKinerja(db, owner, kode);
}

export async function lampiranResponse(
	db: Database,
	storage: FileStorage,
	owner: Owner,
	kode: string
): Promise<Response> {
	const row = await db.query.kinerja.findFirst({
		columns: { lampiranPath: true },
		where: owned(owner, kode)
	});
	const response = row?.lampiranPath ? await storage.respond(row.lampiranPath, kode) : null;
	if (!response) throw notFound('Lampiran tidak ditemukan');
	return response;
}

const audit = (db: Database, owner: Owner, action: AuditAction, id: number, kode: string) =>
	logAudit(db, {
		userId: owner.userId,
		action,
		entity: 'kinerja',
		entityId: id,
		meta: { kode },
		ip: owner.ip
	});
