import { parsePageQuery } from '@kinerja/shared';
import { api } from '#lib/server/api.js';
import { readFilter, readPeriode } from '#lib/server/laporan.js';
import { unwrap } from '#lib/server/load.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const sp = event.url.searchParams;
	const { page, pageSize } = parsePageQuery(sp);
	const client = api(event);
	const [list, opsi] = await Promise.all([
		client.laporan.get({
			query: { ...readFilter(sp), page: String(page), pageSize: String(pageSize) }
		}),
		client.laporan.opsi.get()
	]);
	return {
		list: unwrap(list, event.url),
		opsi: unwrap(opsi, event.url),
		periode: readPeriode(sp)
	};
};
