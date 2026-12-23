import { toWib } from '@kinerja/shared';
import { fail, redirect } from '@sveltejs/kit';
import { api, toApiFailure } from '#lib/server/api.js';
import { setFlash } from '#lib/server/flash.js';
import { fieldErrors } from '#lib/server/form.js';
import { readKinerjaForm, readLampiran, uploadLampiran } from '#lib/server/kinerja.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({ now: toWib(new Date()) });

export const actions: Actions = {
	default: async (event) => {
		const form = await event.request.formData();
		const values = readKinerjaForm(form);
		const lampiran = readLampiran(form);
		if (lampiran.error) {
			return fail(422, {
				values,
				message: lampiran.error,
				fields: fieldErrors({ lampiran: lampiran.error })
			});
		}

		const { data, error } = await api(event).me.kinerja.post(values);
		if (error || !data) {
			const f = toApiFailure(error);
			return fail(f.status, { values, message: f.message, fields: f.fields });
		}

		// Teks sudah tersimpan; bila lampiran gagal, lanjutkan di halaman ubah (bukan input ulang)
		const failed = lampiran.file ? await uploadLampiran(event, data.kode, lampiran.file) : null;
		if (failed) {
			setFlash(event.cookies, 'error', `Kinerja tersimpan, tetapi lampiran gagal: ${failed}`);
			redirect(303, `/pegawai/kinerja/${data.kode}/ubah`);
		}
		setFlash(event.cookies, 'success', `Kinerja ${data.kode} berhasil disimpan`);
		redirect(303, `/pegawai/kinerja/${data.kode}`);
	}
};
