import { describe, expect, test } from 'bun:test';
import { safeRedirectPath } from './url';

describe('safeRedirectPath', () => {
	test('menerima path internal', () => {
		expect(safeRedirectPath('/admin', '/')).toBe('/admin');
		expect(safeRedirectPath('/pegawai/kinerja?page=2', '/')).toBe('/pegawai/kinerja?page=2');
	});

	test.each([
		null,
		undefined,
		'',
		'https://jahat.example',
		'//jahat.example',
		'/\\jahat.example',
		'javascript:alert(1)',
		'admin'
	])('menolak %p', (value) => {
		expect(safeRedirectPath(value, '/aman')).toBe('/aman');
	});
});
