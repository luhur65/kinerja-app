import { fail, redirect, type RequestEvent } from '@sveltejs/kit';
import { api, toApiFailure } from '#lib/server/api.js';
import { setFlash } from '#lib/server/flash.js';
import { formString } from '#lib/server/form.js';
import { unwrap } from '#lib/server/load.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => ({
	kinerja: unwrap(await api(event).kinerja({ kode: event.params.kode }).get(), event.url)
});

/** Muat ulang halaman dengan pesan; dipakai juga saat 409 agar admin melihat isi terbaru. */
function reload(event: RequestEvent, type: 'success' | 'error', message: string): never {
	setFlash(event.cookies, type, message);
	redirect(303, event.url.pathname);
}

export const actions: Actions = {
	terima: async (event) => {
		const { kode } = event.params;
		const form = await event.request.formData();
		const { error } = await api(event)
			.kinerja({ kode })
			.verifikasi.post({ status: 'diterima', alasan: '', versi: formString(form, 'versi') });
		if (error) reload(event, 'error', toApiFailure(error).message);
		reload(event, 'success', `Kinerja ${kode} diterima`);
	},
	tolak: async (event) => {
		const { kode } = event.params;
		const form = await event.request.formData();
		const alasan = formString(form, 'alasan');
		const { error } = await api(event)
			.kinerja({ kode })
			.verifikasi.post({ status: 'ditolak', alasan, versi: formString(form, 'versi') });
		if (error) {
			const f = toApiFailure(error);
			if (f.status !== 422) reload(event, 'error', f.message);
			return fail(422, { alasan, error: f.fields.alasan ?? f.message });
		}
		reload(event, 'success', `Kinerja ${kode} ditolak`);
	},
	hapus: async (event) => {
		const { kode } = event.params;
		const { error } = await api(event).kinerja({ kode }).delete();
		if (error) reload(event, 'error', toApiFailure(error).message);
		setFlash(event.cookies, 'success', `Kinerja ${kode} berhasil dihapus`);
		redirect(303, '/admin/kinerja');
	},
	hapusEvaluasi: async (event) => {
		const { error } = await api(event).kinerja({ kode: event.params.kode }).evaluasi.delete();
		if (error) reload(event, 'error', toApiFailure(error).message);
		reload(event, 'success', 'Evaluasi berhasil dihapus');
	}
};
