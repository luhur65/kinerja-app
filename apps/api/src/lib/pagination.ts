import { parsePageQuery } from '@kinerja/shared';
import { t } from 'elysia';

/**
 * Query paginasi standar. Divalidasi longgar sebagai string lalu dinormalisasi
 * (nilai tidak sah → default), konsisten dengan `parsePageQuery` di web.
 */
export const pageQuery = {
	page: t.Optional(t.String({ maxLength: 10 })),
	pageSize: t.Optional(t.String({ maxLength: 10 }))
};

export const toPage = (q: { page?: string; pageSize?: string }) => parsePageQuery(q);
