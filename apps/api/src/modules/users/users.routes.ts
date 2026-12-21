import type { Database } from '@kinerja/db';
import { Elysia, t } from 'elysia';
import { idParams, toId } from '../../lib/schema';
import type { AuthPlugin } from '../../plugins/auth';
import { resetPassword, setActive } from './users.service';

/** Pengelolaan akun oleh admin (AUTH-07, AUTH-08). */
export const usersRoutes = (deps: { db: Database }, auth: AuthPlugin) =>
	new Elysia({ prefix: '/users' })
		.use(auth)
		.post(
			'/:id/reset-password',
			({ params, user, meta }) =>
				resetPassword(deps.db, { userId: user.id, ip: meta.ip }, toId(params.id)),
			{ auth: { roles: ['admin'] }, params: idParams }
		)
		.patch(
			'/:id/status',
			({ params, body, user, meta }) =>
				setActive(deps.db, { userId: user.id, ip: meta.ip }, toId(params.id), body.isActive),
			{
				auth: { roles: ['admin'] },
				params: idParams,
				body: t.Object({ isActive: t.Boolean({ error: 'Status aktif wajib diisi' }) })
			}
		);
