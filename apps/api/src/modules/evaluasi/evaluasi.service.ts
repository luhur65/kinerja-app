import { evaluasi, kinerja, pegawai, wilayahBinaan, type Database } from '@kinerja/db';
import {
	EVALUASI_MAX,
	PREDIKAT,
	isKinerjaEvaluable,
	isRealDate,
	pageOffset,
	toWib,
	type AuditAction,
	type EvaluasiInput,
	type EvaluasiListItem,
	type KinerjaAdminDetail,
	type Paginated,
	type Predikat
} from '@kinerja/shared';
import { and, count, desc, eq, gte, like, lte, or, type SQL } from 'drizzle-orm';
import { conflict, notFound } from '../../lib/errors';
import { FormReader } from '../../lib/form-reader';
import { containsPattern } from '../../lib/sql';
import { logAudit } from '../audit/audit.service';
import { getKinerja, lockKinerja, type Actor, type Tx } from '../kinerja/kinerja.service';

export async function listEvaluasi(
	db: Database,
	query: {
		page: number;
		pageSize: number;
		q?: string;
		predikat?: Predikat;
		/** YYYY-MM-DD, keduanya termasuk */
		dari?: string;
		sampai?: string;
	}
): Promise<Paginated<EvaluasiListItem>> {
	const conditions: (SQL | undefined)[] = [];
	if (query.predikat) conditions.push(eq(evaluasi.predikat, query.predikat));
	if (query.dari) conditions.push(gte(evaluasi.tanggal, query.dari));
	if (query.sampai) conditions.push(lte(evaluasi.tanggal, query.sampai));
	if (query.q) {
		const pattern = containsPattern(query.q);
		conditions.push(
			or(
				like(pegawai.nama, pattern),
				like(pegawai.nip, pattern),
				like(evaluasi.kode, pattern),
				like(kinerja.kode, pattern)
			)
		);
	}
	const where = and(...conditions);

	const [rows, [totalRow]] = await Promise.all([
		db
			.select({
				kode: evaluasi.kode,
				tanggal: evaluasi.tanggal,
				predikat: evaluasi.predikat,
				kinerja: {
					kode: kinerja.kode,
					deskripsiPekerjaan: kinerja.deskripsiPekerjaan,
					status: kinerja.status
				},
				pegawai: { id: pegawai.id, nip: pegawai.nip, nama: pegawai.nama },
				wilayahBinaan: wilayahBinaan.nama
			})
			.from(evaluasi)
			.innerJoin(kinerja, eq(kinerja.id, evaluasi.kinerjaId))
			.innerJoin(pegawai, eq(pegawai.id, kinerja.pegawaiId))
			.leftJoin(wilayahBinaan, eq(wilayahBinaan.id, pegawai.wilayahBinaanId))
			.where(where)
			.orderBy(desc(evaluasi.tanggal), desc(evaluasi.id))
			.limit(query.pageSize)
			.offset(pageOffset(query.page, query.pageSize)),
		db
			.select({ total: count() })
			.from(evaluasi)
			.innerJoin(kinerja, eq(kinerja.id, evaluasi.kinerjaId))
			.innerJoin(pegawai, eq(pegawai.id, kinerja.pegawaiId))
			.where(where)
	]);
	return {
		data: rows.map(({ pegawai, wilayahBinaan, ...r }) => ({
			...r,
			pegawai: { ...pegawai, wilayahBinaan }
		})),
		meta: { page: query.page, pageSize: query.pageSize, total: totalRow?.total ?? 0 }
	};
}

function parseEvaluasi(input: EvaluasiInput) {
	const r = new FormReader(input);
	const tanggal = r.required('tanggal', 'Tanggal evaluasi', 10);
	if (tanggal && (!isRealDate(tanggal) || tanggal < '2000-01-01')) {
		r.errors.tanggal = 'Tanggal evaluasi tidak valid';
	} else if (tanggal > toWib(new Date()).tanggal) {
		r.errors.tanggal = 'Tanggal evaluasi tidak boleh di masa depan';
	}
	const values = {
		tanggal,
		predikat: r.requiredChoice('predikat', 'Predikat', PREDIKAT),
		hasilEvaluasi: r.requiredText('hasilEvaluasi', 'Hasil evaluasi', EVALUASI_MAX.hasilEvaluasi),
		keterangan: r.text('keterangan', 'Keterangan', EVALUASI_MAX.keterangan)
	};
	r.done();
	return values;
}

/**
 * Evaluasi milik kinerja yang barisnya SUDAH dikunci `lockKinerja`. Sengaja tanpa `for update`:
 * mengunci baris yang belum ada memicu gap lock dan deadlock antar-evaluasi.
 */
async function findEvaluasi(tx: Tx, kinerjaId: number) {
	const [row] = await tx
		.select({ id: evaluasi.id, kode: evaluasi.kode })
		.from(evaluasi)
		.where(eq(evaluasi.kinerjaId, kinerjaId));
	return row;
}

/** Kinerja ditentukan dari path; pegawai & evaluator dari server (EVA-06). */
export async function createEvaluasi(
	db: Database,
	actor: Actor,
	kodeKinerja: string,
	input: EvaluasiInput
): Promise<KinerjaAdminDetail> {
	const values = parseEvaluasi(input);
	const saved = await db.transaction(async (tx) => {
		const row = await lockKinerja(tx, kodeKinerja);
		if (!isKinerjaEvaluable(row.status)) {
			throw conflict('Kinerja harus diverifikasi dulu sebelum dievaluasi');
		}
		if (await findEvaluasi(tx, row.id)) throw conflict('Kinerja ini sudah dievaluasi');
		const [res] = await tx
			.insert(evaluasi)
			.values({
				...values,
				kode: `tmp-${crypto.randomUUID().slice(0, 13)}`,
				kinerjaId: row.id,
				evaluatorId: actor.userId
			})
			.$returningId();
		// Sama seperti kode kinerja: bulan pembuatan (WIB) + ID baris agar selalu unik
		const bulan = toWib(new Date()).tanggal.slice(0, 7).replace('-', '');
		const kode = `EVA-${bulan}-${String(res!.id).padStart(6, '0')}`;
		await tx.update(evaluasi).set({ kode }).where(eq(evaluasi.id, res!.id));
		return { id: res!.id, kode };
	});
	await audit(db, actor, 'evaluasi.create', saved, kodeKinerja);
	return getKinerja(db, kodeKinerja);
}

async function lockEvaluasi(tx: Tx, kodeKinerja: string) {
	const row = await lockKinerja(tx, kodeKinerja);
	const found = await findEvaluasi(tx, row.id);
	if (!found) throw notFound('Evaluasi tidak ditemukan');
	return found;
}

export async function updateEvaluasi(
	db: Database,
	actor: Actor,
	kodeKinerja: string,
	input: EvaluasiInput
): Promise<KinerjaAdminDetail> {
	const values = parseEvaluasi(input);
	const saved = await db.transaction(async (tx) => {
		const found = await lockEvaluasi(tx, kodeKinerja);
		await tx
			.update(evaluasi)
			.set({ ...values, evaluatorId: actor.userId })
			.where(eq(evaluasi.id, found.id));
		return found;
	});
	await audit(db, actor, 'evaluasi.update', saved, kodeKinerja);
	return getKinerja(db, kodeKinerja);
}

export async function deleteEvaluasi(
	db: Database,
	actor: Actor,
	kodeKinerja: string
): Promise<{ ok: true }> {
	const removed = await db.transaction(async (tx) => {
		const found = await lockEvaluasi(tx, kodeKinerja);
		await tx.delete(evaluasi).where(eq(evaluasi.id, found.id));
		return found;
	});
	await audit(db, actor, 'evaluasi.delete', removed, kodeKinerja);
	return { ok: true };
}

const audit = (
	db: Database,
	actor: Actor,
	action: AuditAction,
	row: { id: number; kode: string },
	kodeKinerja: string
) =>
	logAudit(db, {
		userId: actor.userId,
		action,
		entity: 'evaluasi',
		entityId: row.id,
		meta: { kode: row.kode, kinerja: kodeKinerja },
		ip: actor.ip
	});
