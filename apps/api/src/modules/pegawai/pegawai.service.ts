import {
	golongan,
	jabatan,
	pangkat,
	pegawai,
	users,
	wilayahBinaan,
	type Database
} from '@kinerja/db';
import {
	pageOffset,
	type AuditAction,
	type Kredensial,
	type OpsiPegawai,
	type Paginated,
	type PegawaiDetail,
	type PegawaiInput,
	type PegawaiListItem,
	type StatusPegawai
} from '@kinerja/shared';
import { and, asc, count, eq, like, or, type SQL } from 'drizzle-orm';
import { generateTempPassword, hashPassword } from '../../lib/crypto';
import { isDuplicate, isMissingReference } from '../../lib/db-error';
import { AppError, notFound } from '../../lib/errors';
import type { FotoStorage } from '../../lib/foto-storage';
import { containsPattern } from '../../lib/sql';
import { logAudit } from '../audit/audit.service';
import { parsePegawai, parseProfil } from './pegawai.input';

export interface Actor {
	userId: number;
	ip: string;
}

/** URL lewat proxy `/api`; nama berkas sebagai versi agar cache ikut berganti. */
const fotoUrl = (id: number, path: string | null) =>
	path ? `/api/v1/pegawai/${id}/foto?v=${path.slice(0, 8)}` : null;

export interface PegawaiQuery {
	page: number;
	pageSize: number;
	q?: string;
	jabatanId?: number;
	wilayahId?: number;
	status: StatusPegawai;
}

export async function listPegawai(
	db: Database,
	query: PegawaiQuery
): Promise<Paginated<PegawaiListItem>> {
	const conditions: (SQL | undefined)[] = [];
	if (query.q) {
		const pattern = containsPattern(query.q);
		conditions.push(or(like(pegawai.nama, pattern), like(pegawai.nip, pattern)));
	}
	if (query.jabatanId) conditions.push(eq(pegawai.jabatanId, query.jabatanId));
	if (query.wilayahId) conditions.push(eq(pegawai.wilayahBinaanId, query.wilayahId));
	if (query.status !== 'semua') conditions.push(eq(users.isActive, query.status === 'aktif'));
	const where = and(...conditions);

	const [rows, [totalRow]] = await Promise.all([
		db
			.select({
				id: pegawai.id,
				userId: pegawai.userId,
				nip: pegawai.nip,
				nama: pegawai.nama,
				role: users.role,
				isActive: users.isActive,
				jabatan: jabatan.nama,
				wilayahBinaan: wilayahBinaan.nama,
				fotoPath: pegawai.fotoPath
			})
			.from(pegawai)
			.innerJoin(users, eq(users.id, pegawai.userId))
			.leftJoin(jabatan, eq(jabatan.id, pegawai.jabatanId))
			.leftJoin(wilayahBinaan, eq(wilayahBinaan.id, pegawai.wilayahBinaanId))
			.where(where)
			.orderBy(asc(pegawai.nama), asc(pegawai.id))
			.limit(query.pageSize)
			.offset(pageOffset(query.page, query.pageSize)),
		db
			.select({ total: count() })
			.from(pegawai)
			.innerJoin(users, eq(users.id, pegawai.userId))
			.where(where)
	]);
	return {
		data: rows.map(({ fotoPath, ...r }) => ({ ...r, fotoUrl: fotoUrl(r.id, fotoPath) })),
		meta: { page: query.page, pageSize: query.pageSize, total: totalRow?.total ?? 0 }
	};
}

export async function getPegawai(db: Database, id: number): Promise<PegawaiDetail> {
	const ref = { columns: { id: true, nama: true } } as const;
	const row = await db.query.pegawai.findFirst({
		where: eq(pegawai.id, id),
		with: {
			user: {
				columns: { role: true, isActive: true, mustChangePassword: true, lastLoginAt: true }
			},
			jabatan: ref,
			pangkat: ref,
			golongan: ref,
			wilayahBinaan: ref
		}
	});
	if (!row) throw notFound('Pegawai tidak ditemukan');
	return {
		id: row.id,
		userId: row.userId,
		nip: row.nip,
		nama: row.nama,
		role: row.user.role,
		isActive: row.user.isActive,
		mustChangePassword: row.user.mustChangePassword,
		lastLoginAt: row.user.lastLoginAt?.toISOString() ?? null,
		jenisKelamin: row.jenisKelamin,
		tempatLahir: row.tempatLahir,
		tanggalLahir: row.tanggalLahir,
		agama: row.agama,
		statusPerkawinan: row.statusPerkawinan,
		pendidikanTerakhir: row.pendidikanTerakhir,
		noTelp: row.noTelp,
		alamat: row.alamat,
		fotoUrl: fotoUrl(row.id, row.fotoPath),
		jabatan: row.jabatan,
		pangkat: row.pangkat,
		golongan: row.golongan,
		wilayahBinaan: row.wilayahBinaan
	};
}

/** Pilihan untuk form & filter pegawai. */
export async function opsiPegawai(db: Database): Promise<OpsiPegawai> {
	const [j, p, g, w] = await Promise.all([
		db.select({ id: jabatan.id, nama: jabatan.nama }).from(jabatan).orderBy(asc(jabatan.nama)),
		db.select({ id: pangkat.id, nama: pangkat.nama }).from(pangkat).orderBy(asc(pangkat.nama)),
		db.select({ id: golongan.id, nama: golongan.nama }).from(golongan).orderBy(asc(golongan.id)),
		db
			.select({ id: wilayahBinaan.id, nama: wilayahBinaan.nama })
			.from(wilayahBinaan)
			.orderBy(asc(wilayahBinaan.nama))
	]);
	return { jabatan: j, pangkat: p, golongan: g, wilayahBinaan: w };
}

/** Ubah pelanggaran constraint menjadi error per field. */
function toFieldError(error: unknown): unknown {
	const field = (status: number, name: string, message: string) =>
		new AppError(status, status === 409 ? 'CONFLICT' : 'VALIDATION', message, { [name]: message });
	if (isDuplicate(error, 'nip') || isDuplicate(error, 'kode_pegawai')) {
		return field(409, 'nip', 'NIP sudah terdaftar');
	}
	for (const [column, name, label] of [
		['jabatan_id', 'jabatanId', 'Jabatan'],
		['pangkat_id', 'pangkatId', 'Pangkat'],
		['golongan_id', 'golonganId', 'Golongan'],
		['wilayah_binaan_id', 'wilayahBinaanId', 'Wilayah binaan']
	] as const) {
		if (isMissingReference(error, column)) return field(422, name, `${label} tidak ditemukan`);
	}
	return error;
}

/** Buat pegawai beserta akunnya dalam satu transaksi (PGW-02, PGW-03, AUTH-05). */
export async function createPegawai(
	db: Database,
	actor: Actor,
	input: PegawaiInput
): Promise<{ id: number } & Kredensial> {
	const { role, values } = parsePegawai(input);
	const temporaryPassword = generateTempPassword();
	const passwordHash = await hashPassword(temporaryPassword);

	let id: number;
	try {
		id = await db.transaction(async (tx) => {
			const [u] = await tx
				.insert(users)
				.values({ kodePegawai: values.nip, passwordHash, role, mustChangePassword: true })
				.$returningId();
			const [p] = await tx
				.insert(pegawai)
				.values({ ...values, userId: u!.id })
				.$returningId();
			return p!.id;
		});
	} catch (error) {
		throw toFieldError(error);
	}
	await audit(db, actor, 'pegawai.create', id, { nip: values.nip, nama: values.nama, role });
	return { id, kodePegawai: values.nip, temporaryPassword };
}

/** Ubah data pegawai. Mengganti NIP ikut mengganti kode login (AUTH-01). */
export async function updatePegawai(
	db: Database,
	actor: Actor,
	id: number,
	input: PegawaiInput
): Promise<PegawaiDetail> {
	const before = await getPegawai(db, id);
	const { role, values } = parsePegawai(input);
	try {
		await db.transaction(async (tx) => {
			await tx
				.update(users)
				.set({ kodePegawai: values.nip, role })
				.where(eq(users.id, before.userId));
			await tx.update(pegawai).set(values).where(eq(pegawai.id, id));
		});
	} catch (error) {
		throw toFieldError(error);
	}
	await audit(db, actor, 'pegawai.update', id, {
		nip: values.nip,
		...(before.nip !== values.nip && { nipLama: before.nip }),
		...(before.role !== role && { roleLama: before.role, role })
	});
	return getPegawai(db, id);
}

export async function updateProfil(
	db: Database,
	actor: Actor,
	pegawaiId: number,
	input: { noTelp: string; alamat: string }
): Promise<PegawaiDetail> {
	await db.update(pegawai).set(parseProfil(input)).where(eq(pegawai.id, pegawaiId));
	await audit(db, actor, 'profil.update', pegawaiId);
	return getPegawai(db, pegawaiId);
}

export async function setFoto(
	db: Database,
	storage: FotoStorage,
	actor: Actor,
	id: number,
	file: File
): Promise<{ fotoUrl: string | null }> {
	const before = await findFoto(db, id);
	const name = await storage.save(file);
	try {
		await db.update(pegawai).set({ fotoPath: name }).where(eq(pegawai.id, id));
	} catch (error) {
		await storage.remove(name);
		throw error;
	}
	if (before.fotoPath) await storage.remove(before.fotoPath);
	await audit(db, actor, 'pegawai.foto', id);
	return { fotoUrl: fotoUrl(id, name) };
}

export async function fotoResponse(
	db: Database,
	storage: FotoStorage,
	id: number
): Promise<Response> {
	const { fotoPath } = await findFoto(db, id);
	const response = fotoPath ? await storage.respond(fotoPath) : null;
	if (!response) throw notFound('Foto tidak ditemukan');
	return response;
}

async function findFoto(db: Database, id: number) {
	const row = await db.query.pegawai.findFirst({
		columns: { fotoPath: true },
		where: eq(pegawai.id, id)
	});
	if (!row) throw notFound('Pegawai tidak ditemukan');
	return row;
}

const audit = (
	db: Database,
	actor: Actor,
	action: AuditAction,
	id: number,
	meta?: Record<string, unknown>
) =>
	logAudit(db, {
		userId: actor.userId,
		action,
		entity: 'pegawai',
		entityId: id,
		meta,
		ip: actor.ip
	});
