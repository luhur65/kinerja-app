import { fail, redirect } from '@sveltejs/kit';
import { api, toApiFailure } from '#lib/server/api.js';
import { setFlash } from '#lib/server/flash.js';
import { fieldErrors, formString } from '#lib/server/form.js';
import { unwrap } from '#lib/server/load.js';
import { readFoto } from '#lib/server/pegawai.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => ({
	pegawai: unwrap(await api(event).me.profil.get(), event.url)
});

export const actions: Actions = {
	simpan: async (event) => {
		const form = await event.request.formData();
		const values = { noTelp: formString(form, 'noTelp'), alamat: formString(form, 'alamat') };
		const { error } = await api(event).me.profil.patch(values);
		if (error) {
			const f = toApiFailure(error);
			return fail(f.status, { simpan: { values, message: f.message, fields: f.fields } });
		}
		setFlash(event.cookies, 'success', 'Profil berhasil disimpan');
		redirect(303, '/profil');
	},

	foto: async (event) => {
		const foto = readFoto(await event.request.formData());
		if (!foto) {
			return fail(422, { foto: fieldErrors({ foto: 'Pilih berkas foto terlebih dahulu' }) });
		}
		const { error } = await api(event).me.foto.post({ foto });
		if (error) return fail(422, { foto: fieldErrors({ foto: toApiFailure(error).message }) });
		setFlash(event.cookies, 'success', 'Foto berhasil diganti');
		redirect(303, '/profil');
	}
};
