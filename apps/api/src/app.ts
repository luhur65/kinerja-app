import { cors } from '@elysiajs/cors';
import type { Database } from '@kinerja/db';
import { Elysia } from 'elysia';
import { healthRoutes } from './modules/health/health.routes';
import { csrf } from './plugins/csrf';
import { errorHandler } from './plugins/error-handler';

export interface AppDeps {
	db: Pick<Database, 'execute'> & Partial<Database>;
	appOrigin: string;
}

/** Bangun aplikasi Elysia. Dependensi di-inject agar mudah dites. */
export function createApp({ db, appOrigin }: AppDeps) {
	return new Elysia({ prefix: '/api/v1' })
		.use(errorHandler)
		.use(cors({ origin: appOrigin, credentials: true }))
		.use(csrf(appOrigin))
		.use(healthRoutes(db));
}

/** Tipe untuk Eden Treaty di apps/web */
export type App = ReturnType<typeof createApp>;
