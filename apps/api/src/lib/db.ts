import { createDb, type Database } from '@kinerja/db';
import { env } from './env';

let instance: Database | undefined;

/** Koneksi database tunggal untuk proses API. */
export function getDb(): Database {
	instance ??= createDb(env.DATABASE_URL).db;
	return instance;
}
