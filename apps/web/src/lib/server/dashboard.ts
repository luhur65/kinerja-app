import type { Dashboard, Role } from '@kinerja/shared';
import { error, type RequestEvent } from '@sveltejs/kit';
import { api } from './api';
import { unwrap } from './load';

/** Isi dashboard ditentukan API dari sesi; `role` hanya mempersempit tipenya. */
export async function loadDashboard<R extends Role>(
	event: RequestEvent,
	role: R
): Promise<Extract<Dashboard, { role: R }>> {
	const data: Dashboard = unwrap(await api(event).dashboard.get(), event.url);
	if (data.role !== role) error(403, 'Dashboard ini bukan untuk peran Anda');
	return data as Extract<Dashboard, { role: R }>;
}
