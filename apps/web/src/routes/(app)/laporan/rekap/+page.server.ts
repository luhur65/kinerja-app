import { api } from '#lib/server/api.js';
import { readFilter, readPeriode } from '#lib/server/laporan.js';
import { unwrap } from '#lib/server/load.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const sp = event.url.searchParams;
	const client = api(event);
	const [rekap, opsi] = await Promise.all([
		client.laporan.rekap.get({ query: readFilter(sp) }),
		client.laporan.opsi.get()
	]);
	return {
		rekap: unwrap(rekap, event.url).rekap,
		opsi: unwrap(opsi, event.url),
		periode: readPeriode(sp)
	};
};
