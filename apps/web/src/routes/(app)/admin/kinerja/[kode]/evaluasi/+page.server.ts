import { isKinerjaEvaluable, toWib, type EvaluasiInput } from '@kinerja/shared';
import { fail, redirect } from '@sveltejs/kit';
import { api, toApiFailure } from '#lib/server/api.js';
import { setFlash } from '#lib/server/flash.js';
import { formString } from '#lib/server/form.js';
import { unwrap } from '#lib/server/load.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const { kode } = event.params;
	const kinerja = unwrap(await api(event).kinerja({ kode }).get(), event.url);
	if (!isKinerjaEvaluable(kinerja.status)) {
		setFlash(event.cookies, 'error', 'Kinerja harus diverifikasi dulu sebelum dievaluasi');
		redirect(303, `/admin/kinerja/${kode}`);
	}
	const today = toWib(new Date()).tanggal;
	const e = kinerja.evaluasi;
	const values: EvaluasiInput = {
		tanggal: e?.tanggal ?? today,
		predikat: e?.predikat ?? '',
		hasilEvaluasi: e?.hasilEvaluasi ?? '',
		keterangan: e?.keterangan ?? ''
	};
	return { kinerja, today, values };
};

export const actions: Actions = {
	default: async (event) => {
		const { kode } = event.params;
		const form = await event.request.formData();
		const values: EvaluasiInput = {
			tanggal: formString(form, 'tanggal'),
			predikat: formString(form, 'predikat'),
			hasilEvaluasi: formString(form, 'hasilEvaluasi'),
			keterangan: formString(form, 'keterangan')
		};
		// Penanda dari form yang dibuka: jangan diam-diam menimpa evaluasi buatan admin lain
		const edit = formString(form, 'mode') === 'ubah';
		const target = api(event).kinerja({ kode }).evaluasi;
		const { error } = edit ? await target.patch(values) : await target.post(values);
		if (error) {
			const f = toApiFailure(error);
			return fail(f.status, { values, message: f.message, fields: f.fields });
		}
		setFlash(event.cookies, 'success', 'Evaluasi berhasil disimpan');
		redirect(303, `/admin/kinerja/${kode}`);
	}
};
