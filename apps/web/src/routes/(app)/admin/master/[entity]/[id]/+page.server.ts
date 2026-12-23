import { MASTER_CONFIG } from '@kinerja/shared';
import { error as kitError, fail, redirect } from '@sveltejs/kit';
import { api, toApiFailure } from '#lib/server/api.js';
import { setFlash } from '#lib/server/flash.js';
import { unwrap } from '#lib/server/load.js';
import { readMasterForm, requireMasterEntity } from '#lib/server/master.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const entity = requireMasterEntity(event.params.entity);
	const { id } = event.params;
	if (!/^[1-9][0-9]{0,15}$/.test(id)) kitError(404, 'Data tidak ditemukan');
	const item = unwrap(await api(event).master({ entity })({ id }).get(), event.url);
	return { entity, item };
};

export const actions: Actions = {
	default: async (event) => {
		const entity = requireMasterEntity(event.params.entity);
		const values = readMasterForm(await event.request.formData(), entity);
		const { error } = await api(event).master({ entity })({ id: event.params.id }).patch(values);
		if (error) {
			const f = toApiFailure(error);
			return fail(f.status, { values, message: f.message, fields: f.fields });
		}
		setFlash(event.cookies, 'success', `${MASTER_CONFIG[entity].label} berhasil diubah`);
		redirect(303, `/admin/master/${entity}`);
	}
};
