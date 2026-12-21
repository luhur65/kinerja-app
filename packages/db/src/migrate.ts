import { runMigrations } from './migrator';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL belum diset');

const dbName = await runMigrations(url);
console.log(`Migrasi selesai → database "${dbName}"`);
