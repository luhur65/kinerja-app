import { cors } from '@elysiajs/cors';
import type { Database } from '@kinerja/db';
import { Elysia } from 'elysia';
import { auditRoutes } from './modules/audit/audit.routes';
import { authRoutes } from './modules/auth/auth.routes';
import { dashboardRoutes } from './modules/dashboard/dashboard.routes';
import { evaluasiRoutes } from './modules/evaluasi/evaluasi.routes';
import { healthRoutes } from './modules/health/health.routes';
import { kinerjaRoutes } from './modules/kinerja/kinerja.routes';
import { myKinerjaRoutes } from './modules/kinerja/my-kinerja.routes';
import { laporanRoutes, myLaporanRoutes } from './modules/laporan/laporan.routes';
import { masterRoutes } from './modules/master/master.routes';
import { meRoutes } from './modules/pegawai/me.routes';
import { pegawaiRoutes } from './modules/pegawai/pegawai.routes';
import { usersRoutes } from './modules/users/users.routes';
import { createFotoStorage, createLampiranStorage } from './lib/file-storage';
import { authPlugin } from './plugins/auth';
import { csrf } from './plugins/csrf';
import { errorHandler } from './plugins/error-handler';

export interface AppDeps {
	db: Database;
	appOrigin: string;
	sessionTtlHours?: number;
	/** Cookie `Secure` — wajib true di produksi (HTTPS) */
	secureCookie?: boolean;
	/** Folder berkas unggahan (foto pegawai) */
	storageDir?: string;
	/** Percayai X-Forwarded-For untuk IP klien */
	trustProxy?: boolean;
}

/** Bangun aplikasi Elysia. Dependensi di-inject agar mudah dites. */
export function createApp(deps: AppDeps) {
	const ttlHours = deps.sessionTtlHours ?? 8;
	const auth = authPlugin({ db: deps.db, ttlHours, trustProxy: deps.trustProxy ?? false });

	const storageDir = deps.storageDir ?? 'storage';
	const foto = createFotoStorage(storageDir);
	const lampiran = createLampiranStorage(storageDir);

	// Batas body menyeluruh; batas per berkas lebih kecil dan dicek terpisah
	return new Elysia({ prefix: '/api/v1', serve: { maxRequestBodySize: 8 * 1024 * 1024 } })
		.use(errorHandler)
		.use(cors({ origin: deps.appOrigin, credentials: true }))
		.use(csrf(deps.appOrigin))
		.use(healthRoutes(deps.db))
		.use(authRoutes({ db: deps.db, ttlHours, secureCookie: deps.secureCookie ?? false }, auth))
		.use(usersRoutes({ db: deps.db }, auth))
		.use(auditRoutes({ db: deps.db }, auth))
		.use(masterRoutes({ db: deps.db }, auth))
		.use(pegawaiRoutes({ db: deps.db, foto }, auth))
		.use(meRoutes({ db: deps.db, foto }, auth))
		.use(myKinerjaRoutes({ db: deps.db, lampiran }, auth))
		.use(kinerjaRoutes({ db: deps.db, lampiran }, auth))
		.use(evaluasiRoutes({ db: deps.db }, auth))
		.use(laporanRoutes({ db: deps.db }, auth))
		.use(myLaporanRoutes({ db: deps.db }, auth))
		.use(dashboardRoutes({ db: deps.db }, auth));
}

/** Tipe untuk Eden Treaty di apps/web */
export type App = ReturnType<typeof createApp>;
