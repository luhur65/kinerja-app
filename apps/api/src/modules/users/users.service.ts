import { pegawai, users, type Database } from '@kinerja/db';
import { eq } from 'drizzle-orm';
import { generateTempPassword, hashPassword } from '../../lib/crypto';
import { conflict, notFound } from '../../lib/errors';
import { logAudit } from '../audit/audit.service';
import { revokeUserSessions } from '../auth/session.service';

interface Actor {
	userId: number;
	ip: string;
}

/**
 * Reset password akun (AUTH-07): password sementara baru, wajib ganti saat login,
 * semua sesi akun dicabut. Password sementara hanya dikembalikan sekali ini.
 */
export async function resetPassword(
	db: Database,
	actor: Actor,
	userId: number
): Promise<{ kodePegawai: string; temporaryPassword: string }> {
	const user = await db.query.users.findFirst({ where: eq(users.id, userId) });
	if (!user) throw notFound('Akun tidak ditemukan');

	const temporaryPassword = generateTempPassword();
	await db
		.update(users)
		.set({ passwordHash: await hashPassword(temporaryPassword), mustChangePassword: true })
		.where(eq(users.id, userId));
	await revokeUserSessions(db, userId);
	await logAudit(db, {
		userId: actor.userId,
		action: 'password.reset',
		entity: 'user',
		entityId: userId,
		ip: actor.ip
	});
	return { kodePegawai: user.kodePegawai, temporaryPassword };
}

/** Aktifkan / nonaktifkan akun (AUTH-08). Akun nonaktif kehilangan semua sesinya. */
export async function setActive(
	db: Database,
	actor: Actor,
	userId: number,
	isActive: boolean
): Promise<{ id: number; isActive: boolean }> {
	if (userId === actor.userId) throw conflict('Anda tidak dapat mengubah status akun sendiri');
	const user = await db.query.users.findFirst({ where: eq(users.id, userId) });
	if (!user) throw notFound('Akun tidak ditemukan');

	await db.transaction(async (tx) => {
		await tx.update(users).set({ isActive }).where(eq(users.id, userId));
		// Nonaktif = soft delete data pegawai (PGW-05); riwayat kinerja tetap ada
		await tx
			.update(pegawai)
			.set({ deletedAt: isActive ? null : new Date() })
			.where(eq(pegawai.userId, userId));
	});
	if (!isActive) await revokeUserSessions(db, userId);
	await logAudit(db, {
		userId: actor.userId,
		action: isActive ? 'user.activate' : 'user.deactivate',
		entity: 'user',
		entityId: userId,
		ip: actor.ip
	});
	return { id: userId, isActive };
}
