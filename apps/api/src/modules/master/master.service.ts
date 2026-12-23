import { golongan, jabatan, pangkat, pegawai, wilayahBinaan, type Database } from '@kinerja/db';
import {
	MASTER_CONFIG,
	pageOffset,
	type MasterEntity,
	type MasterItem,
	type Paginated
} from '@kinerja/shared';
import { asc, count, eq, like, or, sql, type SQL } from 'drizzle-orm';
import { isDuplicate, isReferenced } from '../../lib/db-error';
import { AppError, conflict, notFound } from '../../lib/errors';
import { containsPattern } from '../../lib/sql';
import { logAudit } from '../audit/audit.service';

export interface MasterInput {
	nama: string;
	kecamatan?: string;
	kabupaten?: string;
	kodePos?: string;
}

interface Actor {
	userId: number;
	ip: string;
}

type MasterTable = typeof jabatan;

// Kolom id/kode/nama keempat tabel identik; di-cast ke satu tipe agar query cukup ditulis sekali
const TABLES: Record<MasterEntity, MasterTable> = {
	jabatan,
	pangkat: pangkat as unknown as MasterTable,
	golongan: golongan as unknown as MasterTable,
	wilayah: wilayahBinaan as unknown as MasterTable
};

const PEGAWAI_FK = {
	jabatan: pegawai.jabatanId,
	pangkat: pegawai.pangkatId,
	golongan: pegawai.golonganId,
	wilayah: pegawai.wilayahBinaanId
} as const;

const regionColumn = (entity: MasterEntity, name: 'kecamatan' | 'kabupaten' | 'kodePos') =>
	MASTER_CONFIG[entity].hasRegion
		? sql<string | null>`${wilayahBinaan[name]}`
		: sql<string | null>`null`;

function selectItems(db: Database, entity: MasterEntity, where: SQL | undefined) {
	const table = TABLES[entity];
	return db
		.select({
			id: table.id,
			kode: table.kode,
			nama: table.nama,
			kecamatan: regionColumn(entity, 'kecamatan'),
			kabupaten: regionColumn(entity, 'kabupaten'),
			kodePos: regionColumn(entity, 'kodePos'),
			jumlahPegawai: count(pegawai.id)
		})
		.from(table)
		.leftJoin(pegawai, eq(PEGAWAI_FK[entity], table.id))
		.where(where)
		.groupBy(table.id);
}

export async function listMaster(
	db: Database,
	entity: MasterEntity,
	query: { page: number; pageSize: number; q?: string }
): Promise<Paginated<MasterItem>> {
	const table = TABLES[entity];
	const pattern = query.q ? containsPattern(query.q) : null;
	const where = pattern ? or(like(table.nama, pattern), like(table.kode, pattern)) : undefined;

	const [data, [totalRow]] = await Promise.all([
		selectItems(db, entity, where)
			.orderBy(asc(table.id))
			.limit(query.pageSize)
			.offset(pageOffset(query.page, query.pageSize)),
		db.select({ total: count() }).from(table).where(where)
	]);
	return {
		data,
		meta: { page: query.page, pageSize: query.pageSize, total: totalRow?.total ?? 0 }
	};
}

export async function getMaster(
	db: Database,
	entity: MasterEntity,
	id: number
): Promise<MasterItem> {
	const [item] = await selectItems(db, entity, eq(TABLES[entity].id, id));
	if (!item) throw notFound(`${MASTER_CONFIG[entity].label} tidak ditemukan`);
	return item;
}

function normalize(entity: MasterEntity, input: MasterInput) {
	const { label, namaMax, hasRegion } = MASTER_CONFIG[entity];
	const clean = (v: string | undefined) => v?.trim().replace(/\s+/g, ' ') || null;
	const nama = clean(input.nama);
	const invalid = (message: string) =>
		new AppError(422, 'VALIDATION', 'Data yang dikirim tidak valid', { nama: message });
	if (!nama) throw invalid(`Nama ${label.toLowerCase()} wajib diisi`);
	if (nama.length > namaMax) throw invalid(`Nama maksimal ${namaMax} karakter`);
	const region = {
		kecamatan: clean(input.kecamatan),
		kabupaten: clean(input.kabupaten),
		kodePos: clean(input.kodePos)
	};
	return { nama, region: hasRegion ? region : null };
}

function duplicateName(entity: MasterEntity): AppError {
	const message = `Nama ${MASTER_CONFIG[entity].label.toLowerCase()} sudah dipakai`;
	return new AppError(409, 'CONFLICT', message, { nama: message });
}

/** Kode berikutnya = nomor terbesar + 1, mis. `JAB-015` (MST-02). */
async function nextKode(db: Database, entity: MasterEntity): Promise<string> {
	const table = TABLES[entity];
	const { prefix } = MASTER_CONFIG[entity];
	const [row] = await db
		.select({
			max: sql<
				string | number | null
			>`max(cast(substring(${table.kode}, ${prefix.length + 2}) as unsigned))`
		})
		.from(table);
	return `${prefix}-${String(Number(row?.max ?? 0) + 1).padStart(3, '0')}`;
}

export async function createMaster(
	db: Database,
	actor: Actor,
	entity: MasterEntity,
	input: MasterInput
): Promise<MasterItem> {
	const { nama, region } = normalize(entity, input);

	// Dua admin bisa mendapat nomor yang sama bersamaan: unique constraint menolak, lalu diulang
	for (let attempt = 0; attempt < 5; attempt++) {
		const kode = await nextKode(db, entity);
		try {
			const [res] = region
				? await db
						.insert(wilayahBinaan)
						.values({ kode, nama, ...region })
						.$returningId()
				: await db.insert(TABLES[entity]).values({ kode, nama }).$returningId();
			const id = res!.id;
			await logAudit(db, {
				userId: actor.userId,
				action: 'master.create',
				entity,
				entityId: id,
				meta: { kode, nama },
				ip: actor.ip
			});
			return await getMaster(db, entity, id);
		} catch (error) {
			if (isDuplicate(error, 'nama')) throw duplicateName(entity);
			if (!isDuplicate(error, 'kode')) throw error;
		}
	}
	throw conflict('Gagal membuat kode, silakan coba lagi');
}

export async function updateMaster(
	db: Database,
	actor: Actor,
	entity: MasterEntity,
	id: number,
	input: MasterInput
): Promise<MasterItem> {
	const before = await getMaster(db, entity, id);
	const { nama, region } = normalize(entity, input);
	try {
		if (region) {
			await db
				.update(wilayahBinaan)
				.set({ nama, ...region })
				.where(eq(wilayahBinaan.id, id));
		} else {
			await db.update(TABLES[entity]).set({ nama }).where(eq(TABLES[entity].id, id));
		}
	} catch (error) {
		// Unique constraint otomatis mengabaikan record sendiri (MST-03)
		if (isDuplicate(error, 'nama')) throw duplicateName(entity);
		throw error;
	}
	await logAudit(db, {
		userId: actor.userId,
		action: 'master.update',
		entity,
		entityId: id,
		meta: { kode: before.kode, namaLama: before.nama, nama },
		ip: actor.ip
	});
	return getMaster(db, entity, id);
}

/** Hapus master data; ditolak bila masih dipakai pegawai (MST-04). */
export async function deleteMaster(
	db: Database,
	actor: Actor,
	entity: MasterEntity,
	id: number
): Promise<{ ok: true }> {
	const item = await getMaster(db, entity, id);
	const { label } = MASTER_CONFIG[entity];
	if (item.jumlahPegawai > 0) {
		throw conflict(
			`${label} "${item.nama}" masih dipakai ${item.jumlahPegawai} pegawai sehingga tidak bisa dihapus`
		);
	}
	try {
		await db.delete(TABLES[entity]).where(eq(TABLES[entity].id, id));
	} catch (error) {
		// Pegawai ditambahkan di antara pengecekan dan penghapusan
		if (isReferenced(error)) {
			throw conflict(`${label} "${item.nama}" masih dipakai pegawai sehingga tidak bisa dihapus`);
		}
		throw error;
	}
	await logAudit(db, {
		userId: actor.userId,
		action: 'master.delete',
		entity,
		entityId: id,
		meta: { kode: item.kode, nama: item.nama },
		ip: actor.ip
	});
	return { ok: true };
}
