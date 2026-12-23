import { isKinerjaEditableByPegawai, toWib } from '@kinerja/shared';
import { fail, redirect } from '@sveltejs/kit';
import { api, toApiFailure } from '#lib/server/api.js';
import { setFlash } from '#lib/server/flash.js';
import { fieldErrors, formString } from '#lib/server/form.js';
import { readKinerjaForm, readLampiran, uploadLampiran } from '#lib/server/kinerja.js';
import { unwrap } from '#lib/server/load.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const { kode } = event.params;
	const kinerja = unwrap(await api(event).me.kinerja({ kode }).get(), event.url);
	if (!isKinerjaEditableByPegawai(kinerja.status)) {
		setFlash(event.cookies, 'error', 'Kinerja yang sudah diterima tidak bisa diubah');
		redirect(303, `/pegawai/kinerja/${kode}`);
	}
	return {
		kinerja,
		today: toWib(new Date()).tanggal,
		values: {
			...toWib(kinerja.tanggal),
			deskripsiPekerjaan: kinerja.deskripsiPekerjaan,
			hasilPekerjaan: kinerja.hasilPekerjaan,
			keterangan: kinerja.keterangan ?? ''
		}
	};
};

export const actions: Actions = {
	default: async (event) => {
		const { kode } = event.params;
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

		const { error } = await api(event).me.kinerja({ kode }).patch(values);
		if (error) {
			const f = toApiFailure(error);
			return fail(f.status, { values, message: f.message, fields: f.fields });
		}

		if (lampiran.file) {
			const failed = await uploadLampiran(event, kode, lampiran.file);
			if (failed) {
				const message = `Isian tersimpan, tetapi lampiran gagal: ${failed}`;
				return fail(422, { values, message, fields: fieldErrors({ lampiran: failed }) });
			}
		} else if (formString(form, 'hapusLampiran') === 'ya') {
			const res = await api(event).me.kinerja({ kode }).lampiran.delete();
			if (res.error) {
				const message = `Isian tersimpan, tetapi lampiran gagal dihapus: ${toApiFailure(res.error).message}`;
				return fail(422, { values, message, fields: fieldErrors() });
			}
		}
		setFlash(event.cookies, 'success', 'Kinerja berhasil disimpan');
		redirect(303, `/pegawai/kinerja/${kode}`);
	}
};
