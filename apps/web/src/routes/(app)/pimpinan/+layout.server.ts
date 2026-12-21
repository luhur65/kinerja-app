import { ROLE_HOME } from '@kinerja/shared';
import { redirect } from '@sveltejs/kit';
import type { LayoutServerLoad } from './$types';

/** Guard UX peran pimpinan (RBAC sesungguhnya ditegakkan API). */
export const load: LayoutServerLoad = async ({ parent }) => {
	const { user } = await parent();
	if (user.role !== 'pimpinan') redirect(303, ROLE_HOME[user.role]);
};
