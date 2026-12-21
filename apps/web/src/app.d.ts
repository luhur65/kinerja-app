// See https://svelte.dev/docs/kit/types#app.d.ts
import type { AuthUser } from '@kinerja/shared';

declare global {
	namespace App {
		interface Locals {
			/** User yang sedang login (diisi `hooks.server.ts` dari `GET /auth/me`) */
			user: AuthUser | null;
			/** Cookie sesi mentah untuk diteruskan ke API */
			sessionCookie: string | null;
		}
		// interface Error {}
		// interface PageData {}
		// interface PageState {}
		// interface Platform {}
	}
}

export {};
