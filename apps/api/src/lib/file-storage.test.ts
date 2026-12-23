import { describe, expect, test } from 'bun:test';
import { detectType } from './file-storage';

const bytes = (...b: number[]) => new Uint8Array(b);

describe('detectType', () => {
	test('mengenali JPG, PNG, WebP, PDF dari isi berkas', () => {
		expect(detectType(new TextEncoder().encode('%PDF-1.7'))).toBe('pdf');
		expect(detectType(bytes(0xff, 0xd8, 0xff, 0xe0))).toBe('jpg');
		expect(detectType(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a))).toBe('png');
		expect(detectType(new TextEncoder().encode('RIFF0000WEBPVP8 '))).toBe('webp');
	});
	test('menolak SVG, HTML, WAV (juga RIFF), dan berkas terpotong', () => {
		for (const s of ['<svg onload="x">', '<html>', 'RIFF0000WAVEfmt ', 'RI', '']) {
			expect(detectType(new TextEncoder().encode(s))).toBeNull();
		}
	});
});
