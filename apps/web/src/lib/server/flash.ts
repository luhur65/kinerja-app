import type { Cookies } from '@sveltejs/kit';
import { dev } from '$app/env';

export type FlashType = 'success' | 'error' | 'info';
export interface Flash {
	id: string;
	type: FlashType;
	message: string;
}

const COOKIE = 'sifo_flash';

/** Simpan pesan sekali-tampil (ditampilkan sebagai toast setelah redirect). */
export function setFlash(cookies: Cookies, type: FlashType, message: string): void {
	const value: Flash = { id: crypto.randomUUID(), type, message: message.slice(0, 300) };
	cookies.set(COOKIE, JSON.stringify(value), {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		secure: !dev,
		maxAge: 60
	});
}

/** Ambil lalu hapus pesan flash. */
export function takeFlash(cookies: Cookies): Flash | null {
	const raw = cookies.get(COOKIE);
	if (!raw) return null;
	cookies.delete(COOKIE, { path: '/' });
	try {
		const v = JSON.parse(raw) as Partial<Flash>;
		if (
			typeof v.id === 'string' &&
			typeof v.message === 'string' &&
			(v.type === 'success' || v.type === 'error' || v.type === 'info')
		) {
			return { id: v.id, type: v.type, message: v.message };
		}
	} catch {
		// cookie rusak: abaikan
	}
	return null;
}
