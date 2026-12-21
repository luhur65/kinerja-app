import { pegawai, sessions, users, type Database } from '@kinerja/db';
import type { AuthUser } from '@kinerja/shared';
import { and, eq, isNull, ne } from 'drizzle-orm';
import { generateToken, sha256Hex } from '../../lib/crypto';

export interface SessionContext {
	sessionId: string;
	expiresAt: Date;
	user: AuthUser;
}

const HOUR = 60 * 60 * 1000;

export async function createSession(
	db: Database,
	userId: number,
	ttlHours: number,
	meta: { ip: string; userAgent: string | null }
): Promise<{ token: string; expiresAt: Date }> {
	const token = generateToken();
	const expiresAt = new Date(Date.now() + ttlHours * HOUR);
	await db.insert(sessions).values({
		id: sha256Hex(token),
		userId,
		expiresAt,
		ip: meta.ip,
		userAgent: meta.userAgent
	});
	return { token, expiresAt };
}

/**
 * Validasi token sesi. Mengembalikan null bila tidak ada / kedaluwarsa / akun nonaktif.
 * Masa berlaku diperpanjang (sliding) bila sisa < separuh TTL (AUTH-03).
 */
export async function validateSession(
	db: Database,
	token: string,
	ttlHours: number
): Promise<SessionContext | null> {
	const id = sha256Hex(token);
	const [row] = await db
		.select({
			sessionId: sessions.id,
			expiresAt: sessions.expiresAt,
			userId: users.id,
			kodePegawai: users.kodePegawai,
			role: users.role,
			isActive: users.isActive,
			mustChangePassword: users.mustChangePassword,
			pegawaiId: pegawai.id,
			nama: pegawai.nama
		})
		.from(sessions)
		.innerJoin(users, eq(users.id, sessions.userId))
		.leftJoin(pegawai, and(eq(pegawai.userId, users.id), isNull(pegawai.deletedAt)))
		.where(eq(sessions.id, id))
		.limit(1);

	if (!row) return null;
	const now = Date.now();
	if (row.expiresAt.getTime() <= now || !row.isActive) {
		await db.delete(sessions).where(eq(sessions.id, id));
		return null;
	}

	let expiresAt = row.expiresAt;
	if (expiresAt.getTime() - now < (ttlHours * HOUR) / 2) {
		expiresAt = new Date(now + ttlHours * HOUR);
		await db.update(sessions).set({ expiresAt }).where(eq(sessions.id, id));
	}

	return {
		sessionId: row.sessionId,
		expiresAt,
		user: {
			id: row.userId,
			kodePegawai: row.kodePegawai,
			role: row.role,
			mustChangePassword: row.mustChangePassword,
			pegawaiId: row.pegawaiId,
			nama: row.nama
		}
	};
}

export async function revokeSession(db: Database, sessionId: string): Promise<void> {
	await db.delete(sessions).where(eq(sessions.id, sessionId));
}

/** Cabut semua sesi user, kecuali (opsional) sesi yang sedang dipakai. */
export async function revokeUserSessions(
	db: Database,
	userId: number,
	exceptSessionId?: string
): Promise<void> {
	await db
		.delete(sessions)
		.where(
			exceptSessionId
				? and(eq(sessions.userId, userId), ne(sessions.id, exceptSessionId))
				: eq(sessions.userId, userId)
		);
}
