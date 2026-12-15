export const APP_NAME = 'SIFO Kinerja';
export const TIMEZONE = 'Asia/Jakarta';
export const LOCALE = 'id-ID';

export const PAGE_SIZE_DEFAULT = 20;
export const PAGE_SIZE_MAX = 100;

export const PASSWORD_MIN_LENGTH = 8;
export const NIP_LENGTH = 18;

export const LOGIN_MAX_ATTEMPTS = 5;
export const LOGIN_WINDOW_MINUTES = 15;

export const FOTO_MAX_BYTES = 2 * 1024 * 1024;
export const LAMPIRAN_MAX_BYTES = 5 * 1024 * 1024;

export interface PageMeta {
	page: number;
	pageSize: number;
	total: number;
}

export interface Paginated<T> {
	data: T[];
	meta: PageMeta;
}

export interface ApiErrorBody {
	error: {
		code: string;
		message: string;
		fields?: Record<string, string>;
	};
}
