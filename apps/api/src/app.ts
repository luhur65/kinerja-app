import { cors } from '@elysiajs/cors';
import type { Database } from '@kinerja/db';
import { Elysia } from 'elysia';
import { auditRoutes } from './modules/audit/audit.routes';
import { authRoutes } from './modules/auth/auth.routes';
import { healthRoutes } from './modules/health/health.routes';
import { masterRoutes } from './modules/master/master.routes';
import { usersRoutes } from './modules/users/users.routes';
import { authPlugin } from './plugins/auth';
import { csrf } from './plugins/csrf';
import { errorHandler } from './plugins/error-handler';

export interface AppDeps {
	db: Database;
	appOrigin: string;
	sessionTtlHours?: number;
	/** Cookie `Secure` — wajib true di produksi (HTTPS) */
	secureCookie?: boolean;
	/** Percayai X-Forwarded-For untuk IP klien */
	trustProxy?: boolean;
}

/** Bangun aplikasi Elysia. Dependensi di-inject agar mudah dites. */
export function createApp(deps: AppDeps) {
	const ttlHours = deps.sessionTtlHours ?? 8;
	const auth = authPlugin({ db: deps.db, ttlHours, trustProxy: deps.trustProxy ?? false });

	return new Elysia({ prefix: '/api/v1' })
		.use(errorHandler)
		.use(cors({ origin: deps.appOrigin, credentials: true }))
		.use(csrf(deps.appOrigin))
		.use(healthRoutes(deps.db))
		.use(authRoutes({ db: deps.db, ttlHours, secureCookie: deps.secureCookie ?? false }, auth))
		.use(usersRoutes({ db: deps.db }, auth))
		.use(auditRoutes({ db: deps.db }, auth))
		.use(masterRoutes({ db: deps.db }, auth));
}

/** Tipe untuk Eden Treaty di apps/web */
export type App = ReturnType<typeof createApp>;
