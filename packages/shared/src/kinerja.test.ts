import { describe, expect, test } from 'bun:test';
import { canTransition, isKinerjaEditableByPegawai, isKinerjaEvaluable } from './kinerja';

describe('state machine kinerja', () => {
	test('admin boleh menerima/menolak kinerja menunggu', () => {
		expect(canTransition('menunggu', 'diterima', 'admin')).toBe(true);
		expect(canTransition('menunggu', 'ditolak', 'admin')).toBe(true);
	});

	test('pegawai dan pimpinan tidak boleh memverifikasi', () => {
		expect(canTransition('menunggu', 'diterima', 'pegawai')).toBe(false);
		expect(canTransition('menunggu', 'diterima', 'pimpinan')).toBe(false);
	});

	test('kinerja diterima bersifat final', () => {
		expect(canTransition('diterima', 'ditolak', 'admin')).toBe(false);
		expect(canTransition('diterima', 'menunggu', 'pegawai')).toBe(false);
		expect(isKinerjaEditableByPegawai('diterima')).toBe(false);
	});

	test('pegawai dapat mengajukan ulang kinerja ditolak', () => {
		expect(canTransition('ditolak', 'menunggu', 'pegawai')).toBe(true);
		expect(isKinerjaEditableByPegawai('ditolak')).toBe(true);
	});

	test('evaluasi hanya untuk kinerja yang sudah diverifikasi', () => {
		expect(isKinerjaEvaluable('menunggu')).toBe(false);
		expect(isKinerjaEvaluable('diterima')).toBe(true);
		expect(isKinerjaEvaluable('ditolak')).toBe(true);
	});
});
