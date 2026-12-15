import { fileURLToPath } from 'node:url';
import { migrate } from 'drizzle-orm/mysql2/migrator';
import mysql from 'mysql2/promise';
import { createDb } from './client';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL belum diset');

// Buat database bila belum ada (dev lokal / Laragon)
const parsed = new URL(url);
const dbName = decodeURIComponent(parsed.pathname.slice(1));
if (!/^[A-Za-z0-9_]+$/.test(dbName)) throw new Error(`Nama database tidak valid: ${dbName}`);
const serverUrl = new URL(url);
serverUrl.pathname = '/';
const conn = await mysql.createConnection(serverUrl.toString());
await conn.query(
	`CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
);
await conn.end();

const { db, pool } = createDb(url);
await migrate(db, { migrationsFolder: fileURLToPath(new URL('../drizzle', import.meta.url)) });
await pool.end();
console.log(`Migrasi selesai → database "${dbName}"`);
