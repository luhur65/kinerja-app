import { parsePageQuery } from '@kinerja/shared';
import { api } from '#lib/server/api.js';
import { unwrap } from '#lib/server/load.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const sp = event.url.searchParams;
	const { page, pageSize } = parsePageQuery(sp);
	const result = unwrap(
		await api(event).audit.get({
			query: {
				page: String(page),
				pageSize: String(pageSize),
				action: sp.get('action') || undefined,
				q: sp.get('q') || undefined
			}
		}),
		event.url
	);
	return { audit: result };
};
