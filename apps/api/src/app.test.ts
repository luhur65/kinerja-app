import { describe, expect, test } from 'bun:test';
import { createApp } from './app';

const ORIGIN = 'http://localhost:5173';
const okDb = { execute: async () => [] } as never;
const downDb = {
	execute: async () => {
		throw new Error('koneksi gagal');
	}
} as never;

const url = (path: string) => `http://localhost/api/v1${path}`;

describe('health', () => {
	test('200 bila database hidup', async () => {
		const res = await createApp({ db: okDb, appOrigin: ORIGIN }).handle(
			new Request(url('/health'))
		);
		expect(res.status).toBe(200);
		expect(await res.json()).toMatchObject({ status: 'ok', database: 'ok' });
	});

	test('503 bila database mati, tanpa membocorkan detail error', async () => {
		const res = await createApp({ db: downDb, appOrigin: ORIGIN }).handle(
			new Request(url('/health'))
		);
		expect(res.status).toBe(503);
		const json = (await res.json()) as { database: string };
		expect(json.database).toBe('down');
		expect(JSON.stringify(json)).not.toContain('koneksi gagal');
	});
});

describe('error handler', () => {
	test('endpoint tak dikenal → 404 berformat standar', async () => {
		const res = await createApp({ db: okDb, appOrigin: ORIGIN }).handle(
			new Request(url('/tidak-ada'))
		);
		expect(res.status).toBe(404);
		expect(await res.json()).toEqual({
			error: { code: 'NOT_FOUND', message: 'Endpoint tidak ditemukan' }
		});
	});
});

describe('csrf', () => {
	test('POST dari origin asing ditolak 403', async () => {
		const res = await createApp({ db: okDb, appOrigin: ORIGIN }).handle(
			new Request(url('/health'), { method: 'POST', headers: { origin: 'https://jahat.example' } })
		);
		expect(res.status).toBe(403);
		expect(((await res.json()) as { error: { code: string } }).error.code).toBe('CSRF');
	});
});
