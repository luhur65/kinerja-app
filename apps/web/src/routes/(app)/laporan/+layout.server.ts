import { ROLE_HOME } from '@kinerja/shared';
import { redirect } from '@sveltejs/kit';
import type { LayoutServerLoad } from './$types';

/** Laporan semua pegawai: admin & pimpinan (RBAC sesungguhnya ditegakkan API). */
export const load: LayoutServerLoad = async ({ parent }) => {
	const { user } = await parent();
	if (user.role === 'pegawai') redirect(303, ROLE_HOME[user.role]);
};
