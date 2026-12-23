import { api } from '#lib/server/api.js';
import { unwrap } from '#lib/server/load.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => ({
	kinerja: unwrap(await api(event).kinerja({ kode: event.params.kode }).get(), event.url)
});
