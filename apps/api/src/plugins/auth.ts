import type { Database } from '@kinerja/db';
import { SESSION_COOKIE, type Role } from '@kinerja/shared';
import { Elysia } from 'elysia';
import { AppError, forbidden, unauthorized } from '../lib/errors';
import { getRequestMeta } from '../lib/request-meta';
import { validateSession } from '../modules/auth/session.service';

export interface AuthDeps {
	db: Database;
	ttlHours: number;
	trustProxy: boolean;
}

export type AuthOptions =
	| true
	| {
			/** Peran yang diizinkan; kosong = semua peran yang login */
			roles?: readonly Role[];
			/** Izinkan akses walau user masih wajib ganti password */
			allowPasswordChange?: boolean;
	  };

let seq = 0;

/**
 * Plugin autentikasi & RBAC (aturan AGENT.md §4.2).
 * Pakai di route: `{ auth: true }` atau `{ auth: { roles: ['admin'] } }` → handler menerima `user`.
 */
export const authPlugin = (deps: AuthDeps) =>
	new Elysia({ name: 'auth', seed: ++seq })
		.derive({ as: 'global' }, async ({ cookie, request, server }) => {
			const meta = getRequestMeta(request, server, deps.trustProxy);
			const token = cookie[SESSION_COOKIE]?.value;
			const session =
				typeof token === 'string' && token.length > 0 && token.length <= 128
					? await validateSession(deps.db, token, deps.ttlHours)
					: null;
			return { session, meta };
		})
		.macro({
			auth: (options: AuthOptions) => ({
				resolve({ session }) {
					if (!session) throw unauthorized();
					const opt = options === true ? {} : options;
					if (session.user.mustChangePassword && !opt.allowPasswordChange) {
						throw new AppError(
							403,
							'PASSWORD_CHANGE_REQUIRED',
							'Anda wajib mengganti password terlebih dahulu'
						);
					}
					if (opt.roles && !opt.roles.includes(session.user.role)) throw forbidden();
					return { user: session.user, sessionId: session.sessionId };
				}
			})
		});

export type AuthPlugin = ReturnType<typeof authPlugin>;
