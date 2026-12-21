import { describe, expect, test } from 'bun:test';
import { formatTanggal, formatTanggalWaktu } from './format';
import { pageRangeLabel, parsePageQuery, totalPages } from './pagination';

describe('format tanggal (Asia/Jakarta)', () => {
	test('UTC 17:30 dihitung sebagai hari berikutnya di WIB', () => {
		expect(formatTanggal('2026-12-21T17:30:00Z')).toBe('22 Desember 2026');
	});
	test('tanggal & waktu dengan WIB', () => {
		expect(formatTanggalWaktu('2026-12-22T07:05:00Z')).toMatch(/^22 Des 2026,? 14[.:]05 WIB$/);
	});
	test('nilai kosong/tidak valid → "-"', () => {
		expect(formatTanggal(null)).toBe('-');
		expect(formatTanggal('bukan tanggal')).toBe('-');
	});
});

describe('paginasi', () => {
	test('default & batas', () => {
		expect(parsePageQuery(new URLSearchParams())).toEqual({ page: 1, pageSize: 20 });
		expect(parsePageQuery(new URLSearchParams('page=-3&pageSize=9999'))).toEqual({
			page: 1,
			pageSize: 100
		});
		expect(parsePageQuery({ page: '2.7', pageSize: 'abc' })).toEqual({ page: 2, pageSize: 20 });
	});
	test('label & total halaman', () => {
		expect(pageRangeLabel({ page: 2, pageSize: 20, total: 35 })).toBe('Menampilkan 21–35 dari 35');
		expect(pageRangeLabel({ page: 1, pageSize: 20, total: 0 })).toBe('Tidak ada data');
		expect(totalPages({ page: 1, pageSize: 20, total: 0 })).toBe(1);
		expect(totalPages({ page: 1, pageSize: 20, total: 41 })).toBe(3);
	});
});
