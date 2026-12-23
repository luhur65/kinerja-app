import { parsePageQuery, toWib } from '@kinerja/shared';
import { api } from '#lib/server/api.js';
import { unwrap } from '#lib/server/load.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const sp = event.url.searchParams;
	const { page, pageSize } = parsePageQuery(sp);
	const list = unwrap(
		await api(event).me.kinerja.get({
			query: {
				page: String(page),
				pageSize: String(pageSize),
				q: sp.get('q') || undefined,
				bulan: sp.get('bulan') || undefined,
				tahun: sp.get('tahun') || undefined,
				status: sp.get('status') || undefined
			}
		}),
		event.url
	);
	return { list, tahunIni: Number(toWib(new Date()).tanggal.slice(0, 4)) };
};
