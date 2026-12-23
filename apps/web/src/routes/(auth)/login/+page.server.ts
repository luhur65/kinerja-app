import { ROLE_HOME, safeRedirectPath } from '@kinerja/shared';
import { fail, redirect } from '@sveltejs/kit';
import { fieldErrors, formString } from '#lib/server/form.js';
import { api, sessionTokenFrom, toApiFailure } from '#lib/server/api.js';
import { setSessionCookie } from '#lib/server/session.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, url }) => {
	if (locals.user) {
		const home = ROLE_HOME[locals.user.role];
		redirect(303, safeRedirectPath(url.searchParams.get('redirectTo'), home));
	}
};

export const actions: Actions = {
	default: async (event) => {
		const form = await event.request.formData();
		const kodePegawai = formString(form, 'kodePegawai').trim();
		const password = formString(form, 'password');

		let result;
		try {
			result = await api(event).auth.login.post({ kodePegawai, password });
		} catch {
			return fail(503, {
				kodePegawai,
				message: 'Server tidak dapat dihubungi. Coba lagi.',
				fields: fieldErrors()
			});
		}

		const { data, error, response } = result;
		if (error || !data) {
			const f = toApiFailure(error);
			return fail(f.status, { kodePegawai, message: f.message, fields: f.fields });
		}

		const token = sessionTokenFrom(response);
		if (!token) {
			return fail(500, {
				kodePegawai,
				message: 'Gagal membuat sesi. Coba lagi.',
				fields: fieldErrors()
			});
		}
		setSessionCookie(event.cookies, token);

		if (data.user.mustChangePassword) redirect(303, '/ganti-password');
		const home = ROLE_HOME[data.user.role];
		redirect(303, safeRedirectPath(event.url.searchParams.get('redirectTo'), home));
	}
};
