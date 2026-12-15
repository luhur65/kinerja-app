import { api } from '#lib/server/api.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ fetch, request }) => {
	try {
		const { data, status } = await api(fetch, request.headers.get('cookie')).health.get();
		return { health: { reachable: true as const, status, database: data?.database ?? 'down' } };
	} catch {
		return { health: { reachable: false as const } };
	}
};
