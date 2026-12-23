import { redirect } from '@sveltejs/kit';
import { api, toApiFailure } from '#lib/server/api.js';
import { setFlash } from '#lib/server/flash.js';
import { unwrap } from '#lib/server/load.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => ({
	kinerja: unwrap(await api(event).me.kinerja({ kode: event.params.kode }).get(), event.url)
});

export const actions: Actions = {
	hapus: async (event) => {
		const { error } = await api(event).me.kinerja({ kode: event.params.kode }).delete();
		if (error) {
			setFlash(event.cookies, 'error', toApiFailure(error).message);
			redirect(303, event.url.pathname);
		}
		setFlash(event.cookies, 'success', `Kinerja ${event.params.kode} berhasil dihapus`);
		redirect(303, '/pegawai/kinerja');
	}
};
