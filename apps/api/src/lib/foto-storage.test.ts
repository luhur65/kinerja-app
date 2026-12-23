import { describe, expect, test } from 'bun:test';
import { detectImage } from './foto-storage';

const bytes = (...b: number[]) => new Uint8Array(b);

describe('detectImage', () => {
	test('mengenali JPG, PNG, WebP dari isi berkas', () => {
		expect(detectImage(bytes(0xff, 0xd8, 0xff, 0xe0))).toBe('jpg');
		expect(detectImage(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a))).toBe('png');
		expect(detectImage(new TextEncoder().encode('RIFF0000WEBPVP8 '))).toBe('webp');
	});
	test('menolak SVG, HTML, WAV (juga RIFF), dan berkas terpotong', () => {
		for (const s of ['<svg onload="x">', '<html>', 'RIFF0000WAVEfmt ', 'RI', '']) {
			expect(detectImage(new TextEncoder().encode(s))).toBeNull();
		}
	});
});
