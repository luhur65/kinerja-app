import { createApp } from './app';
import { getDb } from './lib/db';
import { env } from './lib/env';

const app = createApp({ db: getDb(), appOrigin: env.APP_ORIGIN }).listen(env.API_PORT);

console.log(`🚀 API berjalan di http://${app.server?.hostname}:${app.server?.port}/api/v1`);
