import type { ApiErrorBody } from '@kinerja/shared';
import { Elysia } from 'elysia';
import { env } from '../lib/env';
import { AppError } from '../lib/errors';

const body = (code: string, message: string, fields?: Record<string, string>): ApiErrorBody => ({
	error: fields ? { code, message, fields } : { code, message }
});

/** Error handler terpusat (aturan AGENT.md §4.12). Tidak pernah mengirim stack trace. */
export const errorHandler = new Elysia({ name: 'error-handler' }).onError(
	{ as: 'global' },
	({ code, error, set }) => {
		// AppError dikenali lewat instanceof agar berlaku dari hook mana pun (termasuk onRequest)
		if (error instanceof AppError) {
			set.status = error.status;
			return body(error.code, error.message, error.fields);
		}

		switch (code) {
			case 'VALIDATION': {
				set.status = 422;
				const fields: Record<string, string> = {};
				for (const issue of error.all) {
					if ('path' in issue) {
						const key = issue.path.replace(/^\//, '').replaceAll('/', '.') || '_';
						const custom = (issue as { schema?: { error?: unknown } }).schema?.error;
						fields[key] ??= typeof custom === 'string' ? custom : (issue.summary ?? issue.message);
					}
				}
				return body('VALIDATION', 'Data yang dikirim tidak valid', fields);
			}

			case 'NOT_FOUND':
				set.status = 404;
				return body('NOT_FOUND', 'Endpoint tidak ditemukan');

			case 'PARSE':
				set.status = 400;
				return body('BAD_REQUEST', 'Format request tidak valid');

			default:
				console.error('[api] unhandled error:', error);
				set.status = 500;
				return body(
					'INTERNAL',
					env.isProd ? 'Terjadi kesalahan pada server' : String((error as Error)?.message ?? error)
				);
		}
	}
);
