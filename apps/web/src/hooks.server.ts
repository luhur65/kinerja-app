import { SESSION_COOKIE } from '@kinerja/shared';
import type { Handle } from '@sveltejs/kit/hooks';
import { api } from '#lib/server/api.js';
import { clearSessionCookie } from '#lib/server/session.js';

/** Muat user dari sesi untuk setiap request (otorisasi sesungguhnya tetap di API). */
export const handle: Handle = async ({ event, resolve }) => {
	event.locals.user = null;
	event.locals.sessionCookie = null;

	const token = event.cookies.get(SESSION_COOKIE);
	if (token) {
		try {
			const { data, status } = await api(event).auth.me.get();
			if (data) {
				event.locals.user = data.user;
				event.locals.sessionCookie = token;
			} else if (status === 401) {
				clearSessionCookie(event.cookies);
			}
		} catch {
			// API tidak dapat dihubungi: anggap belum login
		}
	}

	return resolve(event);
};
