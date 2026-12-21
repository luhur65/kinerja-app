import { PAGE_SIZE_DEFAULT, PAGE_SIZE_MAX, type PageMeta } from './constants';

/** Normalisasi page & pageSize dari query string (selalu angka sah). */
export function parsePageQuery(
	params: URLSearchParams | { page?: string | number; pageSize?: string | number }
): { page: number; pageSize: number } {
	const get = (key: 'page' | 'pageSize') =>
		params instanceof URLSearchParams ? params.get(key) : params[key];
	const page = Math.floor(Number(get('page')));
	const size = Math.floor(Number(get('pageSize')));
	return {
		page: Number.isFinite(page) && page >= 1 ? page : 1,
		pageSize: Number.isFinite(size) && size >= 1 ? Math.min(size, PAGE_SIZE_MAX) : PAGE_SIZE_DEFAULT
	};
}

export function pageOffset(page: number, pageSize: number): number {
	return (page - 1) * pageSize;
}

export function totalPages(meta: PageMeta): number {
	return Math.max(1, Math.ceil(meta.total / meta.pageSize));
}

/** "Menampilkan 21–40 dari 135" */
export function pageRangeLabel(meta: PageMeta): string {
	if (meta.total === 0) return 'Tidak ada data';
	const from = (meta.page - 1) * meta.pageSize + 1;
	const to = Math.min(meta.page * meta.pageSize, meta.total);
	return `Menampilkan ${from}–${to} dari ${meta.total}`;
}
