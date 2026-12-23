import { describe, expect, test } from 'bun:test';
import { fromWib, toWib, wibRange } from './wib';

describe('waktu WIB', () => {
	test('pulang-pergi melewati pergantian hari UTC', () => {
		const d = fromWib('2026-01-01', '00:30')!;
		expect(d.toISOString()).toBe('2025-12-31T17:30:00.000Z');
		expect(toWib(d)).toEqual({ tanggal: '2026-01-01', waktu: '00:30' });
	});
	test('menolak tanggal atau jam yang tidak ada', () => {
		for (const [t, w] of [
			['2026-02-30', '08:00'],
			['2026-01-01', '24:00'],
			['01/01/2026', '08:00'],
			['2026-01-01', '']
		] as const) {
			expect(fromWib(t, w)).toBeNull();
		}
	});
	test('rentang bulan & tahun', () => {
		expect(wibRange(2026, 12).from.toISOString()).toBe('2026-11-30T17:00:00.000Z');
		expect(wibRange(2026, 12).to.toISOString()).toBe('2026-12-31T17:00:00.000Z');
		expect(wibRange(2026).from.toISOString()).toBe('2025-12-31T17:00:00.000Z');
	});
});
