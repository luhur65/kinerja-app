/**
 * Akun demo untuk development (JANGAN dijalankan di produksi): admin, pegawai, pimpinan.
 * Password diambil dari SEED_DEMO_PASSWORD di .env.
 */
import { eq } from 'drizzle-orm';
import type { JenisKelamin, Role } from '@kinerja/shared';
import { createDb } from './client';
import { pegawai, users } from './schema';

if (process.env.NODE_ENV === 'production') throw new Error('seed:demo dilarang di produksi');

const password = process.env.SEED_DEMO_PASSWORD;
if (!password || password.length < 8) {
	throw new Error('SEED_DEMO_PASSWORD wajib diisi (min. 8 karakter) di .env');
}

const DEMO: { nip: string; nama: string; role: Exclude<Role, 'admin'>; jk: JenisKelamin }[] = [
	{ nip: '199001012020121001', nama: 'Pegawai Demo', role: 'pegawai', jk: 'L' },
	{ nip: '197501012000032001', nama: 'Pimpinan Demo', role: 'pimpinan', jk: 'P' }
];

const ADMIN_DEMO = 'admin.demo';

const { db, pool } = createDb();
try {
	const passwordHash = await Bun.password.hash(password, 'argon2id');

	if (await db.query.users.findFirst({ where: eq(users.kodePegawai, ADMIN_DEMO) })) {
		console.log(`Akun demo admin (${ADMIN_DEMO}) sudah ada, dilewati.`);
	} else {
		await db
			.insert(users)
			.values({ kodePegawai: ADMIN_DEMO, passwordHash, role: 'admin', mustChangePassword: false });
		console.log(`Akun demo admin dibuat: kode ${ADMIN_DEMO}`);
	}

	for (const d of DEMO) {
		const existing = await db.query.users.findFirst({ where: eq(users.kodePegawai, d.nip) });
		if (existing) {
			console.log(`Akun demo ${d.role} (${d.nip}) sudah ada, dilewati.`);
			continue;
		}
		await db.transaction(async (tx) => {
			const [u] = await tx
				.insert(users)
				.values({ kodePegawai: d.nip, passwordHash, role: d.role, mustChangePassword: false })
				.$returningId();
			await tx
				.insert(pegawai)
				.values({ userId: u!.id, nip: d.nip, nama: d.nama, jenisKelamin: d.jk });
		});
		console.log(`Akun demo ${d.role} dibuat: kode ${d.nip}`);
	}
} finally {
	await pool.end();
}
