import { fail } from '@sveltejs/kit';
import { api, toApiFailure } from '#lib/server/api.js';
import { unwrap } from '#lib/server/load.js';
import { readPegawaiForm } from '#lib/server/pegawai.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => ({
	opsi: unwrap(await api(event).pegawai.opsi.get(), event.url)
});

export const actions: Actions = {
	default: async (event) => {
		const values = readPegawaiForm(await event.request.formData());
		const { data, error } = await api(event).pegawai.post(values);
		if (error || !data) {
			const f = toApiFailure(error);
			return fail(f.status, { values, message: f.message, fields: f.fields });
		}
		// Sengaja tanpa redirect: password sementara tidak boleh masuk URL atau cookie
		return {
			created: {
				id: data.id,
				nama: values.nama,
				kodePegawai: data.kodePegawai,
				temporaryPassword: data.temporaryPassword
			}
		};
	}
};
