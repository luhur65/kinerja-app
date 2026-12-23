import { treaty } from '@elysiajs/eden';
import type { App } from '@kinerja/api';
import { SESSION_COOKIE } from '@kinerja/shared';
import { API_URL } from '$app/env/private';
import type { RequestEvent } from '@sveltejs/kit';

/**
 * Klien API type-safe (Eden Treaty) untuk server SvelteKit (load, form actions, hooks).
 * Meneruskan cookie sesi, IP klien (X-Forwarded-For) dan user agent ke API.
 */
export function api(event: Pick<RequestEvent, 'cookies' | 'request' | 'getClientAddress'>) {
	const token = event.cookies.get(SESSION_COOKIE);
	const headers: Record<string, string> = {
		'x-forwarded-for': safeClientAddress(event),
		'user-agent': event.request.headers.get('user-agent') ?? 'sifo-web'
	};
	if (token) headers.cookie = `${SESSION_COOKIE}=${token}`;
	// parseDate bawaan Eden mengubah teks "2026-12-24" menjadi Date: input tanggal jadi kosong
	// dan tersimpan kosong. Biarkan string apa adanya, sesuai tipe API.
	return treaty<App>(API_URL, { headers, parseDate: false }).api.v1;
}

function safeClientAddress(event: Pick<RequestEvent, 'getClientAddress'>): string {
	try {
		return event.getClientAddress();
	} catch {
		return 'unknown';
	}
}

export interface ApiFailure {
	status: number;
	code: string;
	message: string;
	fields: Record<string, string>;
}

/** Normalisasi error Eden → bentuk `{ error: { code, message, fields } }` dari API. */
export function toApiFailure(error: { status: unknown; value: unknown } | null): ApiFailure {
	const status = typeof error?.status === 'number' ? error.status : 500;
	const body = (error?.value ?? {}) as {
		error?: { code?: string; message?: string; fields?: Record<string, string> };
	};
	return {
		status,
		code: body.error?.code ?? 'INTERNAL',
		message: body.error?.message ?? 'Terjadi kesalahan, silakan coba lagi',
		fields: body.error?.fields ?? {}
	};
}

/** Ambil token sesi dari header Set-Cookie respons API (login). */
export function sessionTokenFrom(response: Response | undefined): string | null {
	const raw = response?.headers.getSetCookie().find((c) => c.startsWith(`${SESSION_COOKIE}=`));
	const value = raw?.split(';')[0]?.slice(SESSION_COOKIE.length + 1);
	return value ? decodeURIComponent(value) : null;
}
