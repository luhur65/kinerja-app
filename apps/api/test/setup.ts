/**
 * Preload `bun test`: siapkan database tes (DATABASE_URL_TEST) bila tersedia.
 * Tes yang butuh database memakai `describe.skipIf(!hasTestDb)`.
 */
import { rm } from 'node:fs/promises';
import { runMigrations } from '@kinerja/db';

const url = process.env.DATABASE_URL_TEST;
if (url) {
	if (!/_test$/.test(new URL(url).pathname)) {
		throw new Error('DATABASE_URL_TEST harus mengarah ke database berakhiran "_test"');
	}
	await runMigrations(url);
}

const { afterAll } = await import('bun:test');
const { stopAllServers, TEST_STORAGE } = await import('./helpers');
afterAll(async () => {
	await stopAllServers();
	await rm(TEST_STORAGE, { recursive: true, force: true });
});
