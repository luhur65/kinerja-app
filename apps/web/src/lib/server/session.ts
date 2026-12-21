import { SESSION_COOKIE } from '@kinerja/shared';
import { dev } from '$app/env';
import type { Cookies } from '@sveltejs/kit';

/** Atribut cookie harus sama dengan yang di-set API (AGENT.md §4.8). */
export function setSessionCookie(cookies: Cookies, token: string): void {
	cookies.set(SESSION_COOKIE, token, {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		secure: !dev
	});
}

export function clearSessionCookie(cookies: Cookies): void {
	cookies.delete(SESSION_COOKIE, { path: '/' });
}
