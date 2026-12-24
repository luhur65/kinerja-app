import { loadDashboard } from '#lib/server/dashboard.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => ({
	dashboard: await loadDashboard(event, 'pimpinan')
});
