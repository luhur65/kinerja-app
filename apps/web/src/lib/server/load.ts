import { error, redirect } from '@sveltejs/kit';
import { toApiFailure } from './api';

/**
 * Ambil `data` dari respons Eden di load function; error API diteruskan sebagai
 * halaman error SvelteKit (401 → ke login).
 */
export function unwrap<T>(
	res: { data: T | null; error: { status: unknown; value: unknown } | null },
	url: URL
): NonNullable<T> {
	if (res.error || res.data === null || res.data === undefined) {
		const f = toApiFailure(res.error);
		if (f.status === 401) {
			redirect(303, `/login?redirectTo=${encodeURIComponent(url.pathname + url.search)}`);
		}
		error(f.status, f.message);
	}
	return res.data;
}
