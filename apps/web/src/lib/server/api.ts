import { treaty } from '@elysiajs/eden';
import type { App } from '@kinerja/api';
import { API_URL } from '$app/env/private';

/**
 * Klien API type-safe (Eden Treaty) untuk dipakai di server SvelteKit
 * (`+page.server.ts`, `+layout.server.ts`, form actions).
 * Teruskan header cookie dari request pengguna agar sesi ikut terbawa.
 */
export function api(fetchFn: typeof fetch, cookie?: string | null) {
	return treaty<App>(API_URL, {
		fetcher: fetchFn,
		headers: cookie ? { cookie } : undefined
	}).api.v1;
}
