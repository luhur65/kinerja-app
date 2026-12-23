import { MASTER_CONFIG, parsePageQuery, totalPages } from '@kinerja/shared';
import { redirect } from '@sveltejs/kit';
import { api, toApiFailure } from '#lib/server/api.js';
import { setFlash } from '#lib/server/flash.js';
import { formString } from '#lib/server/form.js';
import { unwrap } from '#lib/server/load.js';
import { requireMasterEntity } from '#lib/server/master.js';
import { withQuery } from '#lib/url.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const entity = requireMasterEntity(event.params.entity);
	const sp = event.url.searchParams;
	const { page, pageSize } = parsePageQuery(sp);
	const items = unwrap(
		await api(event)
			.master({ entity })
			.get({
				query: { page: String(page), pageSize: String(pageSize), q: sp.get('q') || undefined }
			}),
		event.url
	);
	// Mis. setelah menghapus baris terakhir di halaman terakhir
	const last = totalPages(items.meta);
	if (page > last) redirect(303, withQuery(event.url, { page: last === 1 ? null : last }));
	return { entity, items };
};

export const actions: Actions = {
	hapus: async (event) => {
		const entity = requireMasterEntity(event.params.entity);
		const id = formString(await event.request.formData(), 'id');
		const { error } = await api(event).master({ entity })({ id }).delete();
		if (error) setFlash(event.cookies, 'error', toApiFailure(error).message);
		else setFlash(event.cookies, 'success', `${MASTER_CONFIG[entity].label} berhasil dihapus`);
		// Kembali ke halaman & pencarian yang sama
		redirect(303, withQuery(event.url, { '/hapus': null }));
	}
};
