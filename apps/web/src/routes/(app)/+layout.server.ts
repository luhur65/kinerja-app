import { redirect } from '@sveltejs/kit';
import type { LayoutServerLoad } from './$types';

/** Guard UX: wajib login & wajib ganti password dulu (pengaman sebenarnya di API). */
export const load: LayoutServerLoad = ({ locals, url }) => {
	if (!locals.user) {
		redirect(303, `/login?redirectTo=${encodeURIComponent(url.pathname + url.search)}`);
	}
	if (locals.user.mustChangePassword && url.pathname !== '/ganti-password') {
		redirect(303, '/ganti-password');
	}
	return { user: locals.user };
};
