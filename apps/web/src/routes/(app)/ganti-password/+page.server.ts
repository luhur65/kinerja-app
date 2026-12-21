import { ROLE_HOME } from '@kinerja/shared';
import { fail, redirect } from '@sveltejs/kit';
import { fieldErrors, formString } from '#lib/server/form.js';
import { api, toApiFailure } from '#lib/server/api.js';
import { setFlash } from '#lib/server/flash.js';
import type { Actions } from './$types';

export const actions: Actions = {
	default: async (event) => {
		const form = await event.request.formData();
		const oldPassword = formString(form, 'oldPassword');
		const newPassword = formString(form, 'newPassword');
		const confirmPassword = formString(form, 'confirmPassword');

		if (newPassword !== confirmPassword) {
			return fail(400, {
				message: 'Konfirmasi password tidak sama',
				fields: fieldErrors({ confirmPassword: 'Konfirmasi password tidak sama' })
			});
		}

		const { error } = await api(event).auth['change-password'].post({ oldPassword, newPassword });
		if (error) {
			const f = toApiFailure(error);
			if (f.status === 401) redirect(303, '/login');
			return fail(f.status, { message: f.message, fields: f.fields });
		}

		const role = event.locals.user?.role;
		setFlash(event.cookies, 'success', 'Password berhasil diganti');
		redirect(303, role ? ROLE_HOME[role] : '/login');
	}
};
