import { MASTER_CONFIG } from '@kinerja/shared';
import { fail, redirect } from '@sveltejs/kit';
import { api, toApiFailure } from '#lib/server/api.js';
import { setFlash } from '#lib/server/flash.js';
import { readMasterForm, requireMasterEntity } from '#lib/server/master.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ params }) => ({
	entity: requireMasterEntity(params.entity)
});

export const actions: Actions = {
	default: async (event) => {
		const entity = requireMasterEntity(event.params.entity);
		const values = readMasterForm(await event.request.formData(), entity);
		const { data, error } = await api(event).master({ entity }).post(values);
		if (error || !data) {
			const f = toApiFailure(error);
			return fail(f.status, { values, message: f.message, fields: f.fields });
		}
		setFlash(
			event.cookies,
			'success',
			`${MASTER_CONFIG[entity].label} ${data.kode} berhasil ditambahkan`
		);
		redirect(303, `/admin/master/${entity}`);
	}
};
