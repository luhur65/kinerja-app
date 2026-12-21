import type { Database } from '@kinerja/db';
import { PASSWORD_MIN_LENGTH, SESSION_COOKIE } from '@kinerja/shared';
import { Elysia, t } from 'elysia';
import type { AuthPlugin } from '../../plugins/auth';
import { logAudit } from '../audit/audit.service';
import { changePassword, login } from './auth.service';
import { revokeSession } from './session.service';

export interface AuthRoutesDeps {
	db: Database;
	ttlHours: number;
	secureCookie: boolean;
}

export const authRoutes = (deps: AuthRoutesDeps, auth: AuthPlugin) =>
	new Elysia({ prefix: '/auth' })
		.use(auth)
		.post(
			'/login',
			async ({ body, meta, cookie }) => {
				const result = await login(deps.db, body, meta, deps.ttlHours);
				// Cookie sesi (tanpa Expires): masa berlaku ditegakkan server & diperpanjang saat aktif
				cookie[SESSION_COOKIE]!.set({
					value: result.token,
					httpOnly: true,
					sameSite: 'lax',
					secure: deps.secureCookie,
					path: '/'
				});
				return { user: result.user };
			},
			{
				body: t.Object({
					kodePegawai: t.String({
						minLength: 1,
						maxLength: 32,
						error: 'Kode pegawai wajib diisi'
					}),
					password: t.String({ minLength: 1, maxLength: 200, error: 'Password wajib diisi' })
				})
			}
		)
		.post(
			'/logout',
			async ({ user, sessionId, meta, cookie }) => {
				await revokeSession(deps.db, sessionId);
				await logAudit(deps.db, { userId: user.id, action: 'logout', ip: meta.ip });
				cookie[SESSION_COOKIE]!.remove();
				return { ok: true };
			},
			{ auth: { allowPasswordChange: true } }
		)
		.get('/me', ({ user }) => ({ user }), { auth: { allowPasswordChange: true } })
		.post(
			'/change-password',
			async ({ user, sessionId, meta, body }) => {
				await changePassword(deps.db, { userId: user.id, sessionId, ip: meta.ip }, body);
				return { ok: true };
			},
			{
				auth: { allowPasswordChange: true },
				body: t.Object({
					oldPassword: t.String({
						minLength: 1,
						maxLength: 200,
						error: 'Password lama wajib diisi'
					}),
					newPassword: t.String({
						minLength: PASSWORD_MIN_LENGTH,
						maxLength: 200,
						error: `Password baru minimal ${PASSWORD_MIN_LENGTH} karakter`
					})
				})
			}
		);
