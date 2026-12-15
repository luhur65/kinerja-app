import { Elysia } from 'elysia';
import { AppError } from '../lib/errors';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Proteksi CSRF (SEC-12) — dipasang bersama cookie SameSite=Lax.
 * Request yang mengubah data dari browser WAJIB ber-Origin sama dengan APP_ORIGIN.
 * Request tanpa header Origin (server SvelteKit → API) diizinkan: tidak membawa cookie korban.
 */
export const csrf = (allowedOrigin: string) =>
	new Elysia({ name: 'csrf' }).onRequest(({ request }) => {
		if (SAFE_METHODS.has(request.method)) return;
		const origin = request.headers.get('origin');
		if (origin && origin !== allowedOrigin) {
			throw new AppError(403, 'CSRF', 'Origin request tidak diizinkan');
		}
	});
