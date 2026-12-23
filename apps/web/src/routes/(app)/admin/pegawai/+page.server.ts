import { parsePageQuery } from '@kinerja/shared';
import { api } from '#lib/server/api.js';
import { unwrap } from '#lib/server/load.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const sp = event.url.searchParams;
	const { page, pageSize } = parsePageQuery(sp);
	const client = api(event);
	const [list, opsi] = await Promise.all([
		client.pegawai.get({
			query: {
				page: String(page),
				pageSize: String(pageSize),
				q: sp.get('q') || undefined,
				jabatan: sp.get('jabatan') || undefined,
				wilayah: sp.get('wilayah') || undefined,
				status: sp.get('status') || undefined
			}
		}),
		client.pegawai.opsi.get()
	]);
	return { list: unwrap(list, event.url), opsi: unwrap(opsi, event.url) };
};
