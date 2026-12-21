import { fileURLToPath } from 'node:url';
import { migrate } from 'drizzle-orm/mysql2/migrator';
import mysql from 'mysql2/promise';
import { createDb } from './client';

const MIGRATIONS_FOLDER = fileURLToPath(new URL('../drizzle', import.meta.url));

/** Buat database (bila belum ada) lalu terapkan semua migrasi. Mengembalikan nama database. */
export async function runMigrations(url: string): Promise<string> {
	const parsed = new URL(url);
	const dbName = decodeURIComponent(parsed.pathname.slice(1));
	if (!/^[A-Za-z0-9_]+$/.test(dbName)) throw new Error(`Nama database tidak valid: ${dbName}`);

	const serverUrl = new URL(url);
	serverUrl.pathname = '/';
	const conn = await mysql.createConnection(serverUrl.toString());
	try {
		await conn.query(
			`CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
		);
	} finally {
		await conn.end();
	}

	const { db, pool } = createDb(url);
	try {
		await migrate(db, { migrationsFolder: MIGRATIONS_FOLDER });
	} finally {
		await pool.end();
	}
	return dbName;
}
