import { redirect } from '@sveltejs/kit';
import { api } from '#lib/server/api.js';
import { setFlash } from '#lib/server/flash.js';
import { clearSessionCookie } from '#lib/server/session.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = () => {
	redirect(303, '/');
};

export const actions: Actions = {
	default: async (event) => {
		if (event.locals.user) {
			try {
				await api(event).auth.logout.post();
			} catch {
				// tetap hapus cookie lokal walau API tidak terjangkau
			}
		}
		clearSessionCookie(event.cookies);
		setFlash(event.cookies, 'info', 'Anda telah keluar');
		redirect(303, '/login');
	}
};
