import { drizzle } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';
import * as schema from './schema';

export function createDb(url = process.env.DATABASE_URL) {
	if (!url) throw new Error('DATABASE_URL belum diset (lihat .env.example)');
	const pool = mysql.createPool({ uri: url, connectionLimit: 10, timezone: 'Z' });
	const db = drizzle(pool, { schema, mode: 'default' });
	return { db, pool };
}

export type Database = ReturnType<typeof createDb>['db'];
