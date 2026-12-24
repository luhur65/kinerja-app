import type { Database } from '@kinerja/db';
import type { Dashboard } from '@kinerja/shared';
import { Elysia } from 'elysia';
import { ownPegawaiId } from '../../lib/own-pegawai';
import type { AuthPlugin } from '../../plugins/auth';
import { dashboardAdmin, dashboardPegawai, dashboardPimpinan } from './dashboard.service';

/** Satu endpoint; isinya ditentukan peran di sesi (DSB-01..03), bukan parameter. */
export const dashboardRoutes = ({ db }: { db: Database }, plugin: AuthPlugin) =>
	new Elysia({ prefix: '/dashboard' }).use(plugin).get(
		'/',
		({ user, meta }): Promise<Dashboard> => {
			switch (user.role) {
				case 'admin':
					return dashboardAdmin(db);
				case 'pimpinan':
					return dashboardPimpinan(db);
				case 'pegawai':
					return dashboardPegawai(db, {
						pegawaiId: ownPegawaiId(user),
						userId: user.id,
						ip: meta.ip
					});
			}
		},
		{ auth: true }
	);
