import { drizzle } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';
import * as schema from './schema';

export function createDb(url = process.env.DATABASE_URL) {
	if (!url) throw new Error('DATABASE_URL belum diset (lihat .env.example)');
	const pool = mysql.createPool({ uri: url, connectionLimit: 10, timezone: 'Z' });

	// Semua waktu disimpan & dibaca sebagai UTC. Tanpa ini, default kolom (NOW(),
	// CURRENT_TIMESTAMP) memakai zona sistem server MySQL (mis. WIB di Laragon)
	// sementara driver membacanya sebagai UTC → selisih 7 jam.
	pool.pool.on('connection', (conn) => {
		conn.query("SET time_zone = '+00:00'");
	});

	const db = drizzle(pool, { schema, mode: 'default' });
	return { db, pool };
}

export type Database = ReturnType<typeof createDb>['db'];
