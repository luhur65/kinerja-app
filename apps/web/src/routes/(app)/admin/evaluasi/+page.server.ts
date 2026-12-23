import { parsePageQuery } from '@kinerja/shared';
import { api } from '#lib/server/api.js';
import { unwrap } from '#lib/server/load.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const sp = event.url.searchParams;
	const { page, pageSize } = parsePageQuery(sp);
	const list = await api(event).evaluasi.get({
		query: {
			page: String(page),
			pageSize: String(pageSize),
			q: sp.get('q') || undefined,
			predikat: sp.get('predikat') || undefined,
			dari: sp.get('dari') || undefined,
			sampai: sp.get('sampai') || undefined
		}
	});
	return { list: unwrap(list, event.url) };
};
