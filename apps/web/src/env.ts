import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	API_URL: {
		description: 'URL API Elysia yang dipanggil dari server SvelteKit',
		schema: (value) => {
			const url = value || 'http://localhost:3001';
			try {
				new URL(url);
			} catch {
				throw new Error(`API_URL tidak valid: ${url}`);
			}
			return url;
		}
	},
	STIMULSOFT_LICENSE_KEY: {
		description: 'Isi license.key Stimulsoft; kosong = laporan bertanda air Trial',
		schema: (value) => value?.trim() ?? ''
	}
});
