import { sql } from 'drizzle-orm';
import { Elysia } from 'elysia';
import type { Database } from '@kinerja/db';

export const healthRoutes = (db: Pick<Database, 'execute'>) =>
	new Elysia({ prefix: '/health' }).get('/', async ({ set }) => {
		let database: 'ok' | 'down' = 'ok';
		try {
			await db.execute(sql`select 1`);
		} catch {
			database = 'down';
			set.status = 503;
		}
		return {
			status: database === 'ok' ? 'ok' : 'degraded',
			database,
			time: new Date().toISOString()
		};
	});
