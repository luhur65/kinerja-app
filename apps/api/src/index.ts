import { createApp } from './app';
import { getDb } from './lib/db';
import { env } from './lib/env';

const app = createApp({
	db: getDb(),
	appOrigin: env.APP_ORIGIN,
	sessionTtlHours: env.SESSION_TTL_HOURS,
	secureCookie: env.isProd,
	trustProxy: env.TRUST_PROXY,
	storageDir: env.STORAGE_DIR
}).listen(env.API_PORT);

console.log(`🚀 API berjalan di http://${app.server?.hostname}:${app.server?.port}/api/v1`);
