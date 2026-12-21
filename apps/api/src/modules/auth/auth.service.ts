import { users, type Database } from '@kinerja/db';
import {
	LOGIN_MAX_ATTEMPTS,
	LOGIN_MAX_ATTEMPTS_PER_KODE,
	LOGIN_WINDOW_MINUTES,
	type AuthUser
} from '@kinerja/shared';
import { eq } from 'drizzle-orm';
import { hashPassword, verifyPassword } from '../../lib/crypto';
import { AppError, badRequest, tooManyRequests } from '../../lib/errors';
import type { RequestMeta } from '../../lib/request-meta';
import { logAudit } from '../audit/audit.service';
import { blockedFor, clearFailures, registerFailure } from './rate-limit.service';
import { createSession, revokeUserSessions, validateSession } from './session.service';

const INVALID_CREDENTIALS = 'Kode pegawai atau password salah';

// Hash dummy agar waktu respons sama walau kode pegawai tidak terdaftar (cegah enumerasi akun)
let dummyHash: Promise<string> | undefined;
const getDummyHash = () => (dummyHash ??= hashPassword('dummy-password-untuk-timing'));

export interface LoginResult {
	token: string;
	expiresAt: Date;
	user: AuthUser;
}

export async function login(
	db: Database,
	input: { kodePegawai: string; password: string },
	meta: RequestMeta,
	ttlHours: number
): Promise<LoginResult> {
	const kode = input.kodePegawai.trim();
	const pairKey = `ip:${meta.ip}|kode:${kode.toLowerCase()}`;
	const kodeKey = `kode:${kode.toLowerCase()}`;
	const limits = [
		{ key: pairKey, max: LOGIN_MAX_ATTEMPTS },
		{ key: kodeKey, max: LOGIN_MAX_ATTEMPTS_PER_KODE }
	];

	const wait = await blockedFor(db, limits);
	if (wait !== null) {
		await logAudit(db, { action: 'login.blocked', meta: { kodePegawai: kode }, ip: meta.ip });
		const minutes = Math.max(1, Math.ceil(wait / 60_000));
		throw tooManyRequests(`Terlalu banyak percobaan login. Coba lagi dalam ${minutes} menit.`);
	}

	const user = await db.query.users.findFirst({ where: eq(users.kodePegawai, kode) });
	const passwordOk = await verifyPassword(
		input.password,
		user?.passwordHash ?? (await getDummyHash())
	);

	if (!user || !passwordOk || !user.isActive) {
		await registerFailure(db, [pairKey, kodeKey], LOGIN_WINDOW_MINUTES);
		await logAudit(db, {
			userId: user?.id ?? null,
			action: 'login.failed',
			meta: {
				kodePegawai: kode,
				reason: !user ? 'unknown' : !passwordOk ? 'password' : 'inactive'
			},
			ip: meta.ip
		});
		throw new AppError(401, 'INVALID_CREDENTIALS', INVALID_CREDENTIALS);
	}

	await clearFailures(db, pairKey);
	const { token, expiresAt } = await createSession(db, user.id, ttlHours, meta);
	await db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, user.id));
	await logAudit(db, { userId: user.id, action: 'login.success', ip: meta.ip });

	const session = await validateSession(db, token, ttlHours);
	if (!session) throw new Error('Sesi baru tidak valid');
	return { token, expiresAt, user: session.user };
}

export async function changePassword(
	db: Database,
	ctx: { userId: number; sessionId: string; ip: string },
	input: { oldPassword: string; newPassword: string }
): Promise<void> {
	const user = await db.query.users.findFirst({ where: eq(users.id, ctx.userId) });
	if (!user) throw new AppError(401, 'UNAUTHORIZED', 'Silakan login terlebih dahulu');

	if (!(await verifyPassword(input.oldPassword, user.passwordHash))) {
		throw badRequest('Password lama salah', { oldPassword: 'Password lama salah' });
	}
	if (input.oldPassword === input.newPassword) {
		throw badRequest('Password baru harus berbeda dari password lama', {
			newPassword: 'Password baru harus berbeda dari password lama'
		});
	}

	await db
		.update(users)
		.set({ passwordHash: await hashPassword(input.newPassword), mustChangePassword: false })
		.where(eq(users.id, user.id));
	// Sesi di perangkat lain dicabut; sesi saat ini tetap berlaku
	await revokeUserSessions(db, user.id, ctx.sessionId);
	await logAudit(db, { userId: user.id, action: 'password.change', ip: ctx.ip });
}
