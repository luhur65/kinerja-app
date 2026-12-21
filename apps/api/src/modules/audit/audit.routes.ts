import type { Database } from '@kinerja/db';
import { isAuditAction } from '@kinerja/shared';
import { Elysia, t } from 'elysia';
import { AppError } from '../../lib/errors';
import { pageQuery, toPage } from '../../lib/pagination';
import type { AuthPlugin } from '../../plugins/auth';
import { listAudit } from './audit.service';

export const auditRoutes = (deps: { db: Database }, auth: AuthPlugin) =>
	new Elysia({ prefix: '/audit' }).use(auth).get(
		'/',
		({ query }) => {
			// Jangan pakai t.Optional(t.UnionEnum): Elysia mengisi default = anggota pertama
			const action = query.action || undefined;
			if (action !== undefined && !isAuditAction(action)) {
				throw new AppError(422, 'VALIDATION', 'Data yang dikirim tidak valid', {
					action: 'Jenis aksi tidak dikenal'
				});
			}
			return listAudit(deps.db, {
				...toPage(query),
				action,
				q: query.q?.trim() || undefined
			});
		},
		{
			auth: { roles: ['admin'] },
			query: t.Object({
				...pageQuery,
				action: t.Optional(t.String({ maxLength: 32 })),
				q: t.Optional(t.String({ maxLength: 64 }))
			})
		}
	);
