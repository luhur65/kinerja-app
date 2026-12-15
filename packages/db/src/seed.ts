/**
 * Seed master data (diambil dari seeder aplikasi Laravel lama) + akun admin awal.
 * Idempoten: aman dijalankan berulang.
 */
import { eq, sql } from 'drizzle-orm';
import { createDb } from './client';
import { golongan, jabatan, pangkat, users, wilayahBinaan } from './schema';

const JABATAN = [
	'KEPALA UPT BP3 WILAYAH IX',
	'KEPALA SUB. TUG. TU',
	'POPT-PHP',
	'KOORDINATOR PENYULUH',
	'KJF SUMBER DAYA/PPL CINTA RAKYAT',
	'KJF SUPERVISI/PPL TANJUNG REJO I',
	'PPL KOLAM, BANDAR SETIA',
	'PPL AMPLAS/KJF PROGRAMA',
	'PPL CINTA DAMAI I & II',
	'PPL TANJUNG REJO II',
	'PPL PEMATANG LALANG',
	'PPL PERCUT',
	'PETUGAS IB',
	'PETUGAS JAGA MALAM'
];

const PANGKAT = [
	'PENATA TKI',
	'PENATA MUDA TKI',
	'PEMBINA',
	'PENATA',
	'AHLI PERTAMA PENYULUH PERTANIAN'
];

const GOLONGAN = ['I', 'II', 'III', 'IV'].flatMap((g) =>
	['A', 'B', 'C', 'D'].map((s) => `${g}${s}`)
);

const WILAYAH = [
	'Percut',
	'Cinta Rakyat',
	'Tanjung Rejo I',
	'Kolam',
	'Amplas',
	'Sei Rotan',
	'Cinta Damai I & II',
	'Tanjung Selamat',
	'Pematang Lalang'
];

const kode = (prefix: string, i: number) => `${prefix}-${String(i + 1).padStart(3, '0')}`;

const { db, pool } = createDb();

try {
	await db
		.insert(jabatan)
		.values(JABATAN.map((nama, i) => ({ kode: kode('JAB', i), nama })))
		.onDuplicateKeyUpdate({ set: { kode: sql`${jabatan.kode}` } });

	await db
		.insert(pangkat)
		.values(PANGKAT.map((nama, i) => ({ kode: kode('PKT', i), nama })))
		.onDuplicateKeyUpdate({ set: { kode: sql`${pangkat.kode}` } });

	await db
		.insert(golongan)
		.values(GOLONGAN.map((nama, i) => ({ kode: kode('GOL', i), nama })))
		.onDuplicateKeyUpdate({ set: { kode: sql`${golongan.kode}` } });

	await db
		.insert(wilayahBinaan)
		.values(WILAYAH.map((nama, i) => ({ kode: kode('WIL', i), nama })))
		.onDuplicateKeyUpdate({ set: { kode: sql`${wilayahBinaan.kode}` } });

	const adminKode = process.env.SEED_ADMIN_KODE ?? 'admin';
	const adminPassword = process.env.SEED_ADMIN_PASSWORD;
	const existing = await db.query.users.findFirst({ where: eq(users.kodePegawai, adminKode) });

	if (existing) {
		console.log(`Admin "${adminKode}" sudah ada, dilewati.`);
	} else {
		if (!adminPassword || adminPassword.length < 8) {
			throw new Error('SEED_ADMIN_PASSWORD wajib diisi (min. 8 karakter) di .env');
		}
		await db.insert(users).values({
			kodePegawai: adminKode,
			passwordHash: await Bun.password.hash(adminPassword, 'argon2id'),
			role: 'admin',
			mustChangePassword: true
		});
		console.log(`Admin "${adminKode}" dibuat (wajib ganti password saat login pertama).`);
	}

	console.log(
		`Seed selesai: ${JABATAN.length} jabatan, ${PANGKAT.length} pangkat, ${GOLONGAN.length} golongan, ${WILAYAH.length} wilayah.`
	);
} finally {
	await pool.end();
}
